import { httpx, log, pops } from "@/env";
import { PanelUISize } from "@components/setting/panel-ui-size";
import { GM_info } from "ViteGM";
import Qmsg from "qmsg";

/**
 * 从脚本元数据（meta.js / GM_info.scriptMetaStr）中读取指定键的值
 * @param metaText 元数据文本
 * @param key 键名，如 version、updateURL
 */
function parseMetaHeader(metaText: string, key: string): string {
  const regExp = new RegExp(`^\\s*\\/\\/\\s*@${key}\\s+(\\S+)`, "m");
  const match = regExp.exec(metaText);
  return match ? match[1] : "";
}

/**
 * 比较两个版本号
 * @returns 大于 0 表示 versionA 比 versionB 新，小于 0 表示 versionB 比 versionA 新
 */
function compareVersion(versionA: string, versionB: string): number {
  const isLegacyDateVersion = (version: string) => /^20\d{2}\.\d{1,2}\.\d{1,2}(\.\d{1,2})?$/.test(version);
  const legacyA = isLegacyDateVersion(versionA);
  const legacyB = isLegacyDateVersion(versionB);
  if (legacyA !== legacyB) {
    // 旧版使用时间版本号（如 2026.12.21.16），统一视为早于新的语义化版本（如 1.2.0）
    return legacyA ? -1 : 1;
  }
  const versionAList = versionA.split(".").map((it) => Number.parseInt(it, 10) || 0);
  const versionBList = versionB.split(".").map((it) => Number.parseInt(it, 10) || 0);
  const maxLength = Math.max(versionAList.length, versionBList.length);
  for (let index = 0; index < maxLength; index++) {
    const valueA = versionAList[index] ?? 0;
    const valueB = versionBList[index] ?? 0;
    if (valueA !== valueB) {
      return valueA - valueB;
    }
  }
  return 0;
}

/**
 * 手动检查更新（读取 @updateURL 的 meta.js 比较版本号）
 */
export const ScriptUpdate = {
  /**
   * 当前脚本版本
   */
  getCurrentVersion(): string {
    return String(GM_info?.script?.version || parseMetaHeader(GM_info?.scriptMetaStr ?? "", "version"));
  },
  /**
   * 更新检查地址（@updateURL）
   */
  getUpdateUrl(): string {
    return String(
      GM_info?.script?.updateURL || parseMetaHeader(GM_info?.scriptMetaStr ?? "", "updateURL") || this.getDownloadUrl()
    );
  },
  /**
   * 新版本下载地址（@downloadURL）
   */
  getDownloadUrl(): string {
    return String(
      GM_info?.script?.downloadURL ||
        parseMetaHeader(GM_info?.scriptMetaStr ?? "", "downloadURL") ||
        this.getUpdateUrl()
    );
  },
  /**
   * 手动检查更新
   */
  async checkUpdate() {
    const currentVersion = this.getCurrentVersion();
    const updateUrl = this.getUpdateUrl();
    if (updateUrl === "") {
      Qmsg.error("检查更新失败：脚本缺少 @updateURL");
      return;
    }
    const $loading = Qmsg.loading("正在检查更新...");
    let isSuccess = false;
    let statusCode = 0;
    let responseText = "";
    try {
      const response = await httpx.get(`${updateUrl}${updateUrl.includes("?") ? "&" : "?"}_t=${Date.now()}`, {
        anonymous: true,
        nocache: true,
        timeout: 15000,
        allowInterceptConfig: false,
        headers: {
          Accept: "*/*",
        },
      });
      isSuccess = response.isSuccess;
      statusCode = response.statusCode;
      responseText = response.data?.responseText ?? "";
    } catch (error) {
      log.error(["检查更新：请求异常", error]);
    }
    $loading.close();
    if (!isSuccess) {
      Qmsg.error(`检查更新失败：请求失败（状态码 ${statusCode}）`);
      return;
    }
    const latestVersion = parseMetaHeader(responseText, "version");
    if (latestVersion === "") {
      log.error(["检查更新：未能解析最新版本号", responseText]);
      Qmsg.error("检查更新失败：未能解析最新版本号");
      return;
    }
    log.info(`检查更新：当前版本 ${currentVersion}，最新版本 ${latestVersion}`);
    const compareResult = compareVersion(latestVersion, currentVersion);
    if (compareResult === 0) {
      Qmsg.success(`当前已是最新版本：${currentVersion}`);
      return;
    }
    if (compareResult < 0) {
      Qmsg.warning(`当前版本（${currentVersion}）高于线上版本（${latestVersion}），无需更新`);
      return;
    }
    const downloadUrl = this.getDownloadUrl();
    pops.confirm({
      title: {
        text: "发现新版本",
        position: "center",
      },
      content: {
        text: /*html*/ `
          <div class="dy-script-update-info">
            <div><span>当前版本：</span><span>${currentVersion}</span></div>
            <div><span>最新版本：</span><span>${latestVersion}</span></div>
          </div>`,
        html: true,
      },
      btn: {
        ok: {
          enable: downloadUrl !== "",
          text: "前往更新",
          callback: () => {
            window.open(downloadUrl, "_blank");
          },
        },
        cancel: {
          enable: true,
          text: "关闭",
        },
      },
      mask: {
        enable: true,
        clickEvent: {
          toClose: true,
        },
      },
      drag: true,
      width: PanelUISize.info.width,
      height: PanelUISize.info.height,
      style: /*css*/ `
        .dy-script-update-info {
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding: 8px 0;
          font-size: 14px;
        }`,
    });
  },
};
