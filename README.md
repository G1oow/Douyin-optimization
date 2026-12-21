<!-- prettier-ignore -->
<div align="center">

<img src="docs/icon.png" alt="抖音优化图标" height="128" />

# 抖音优化

一个面向抖音网页版的油猴脚本：视频过滤、界面净化、播放增强、快捷键改造，以及 PC 与移动端分享页适配。

[![CI](https://img.shields.io/github/actions/workflow/status/G1oow/Douyin-optimization/ci.yml?style=flat-square&label=CI)](https://github.com/G1oow/Douyin-optimization/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.13.0-3c873a?style=flat-square)
![pnpm](https://img.shields.io/badge/pnpm-%3E%3D9.14.0-f69220?style=flat-square)
[![License](https://img.shields.io/badge/License-GPL--3.0--only-blue?style=flat-square)](LICENSE)

[功能特性](#功能特性) · [安装](#安装) · [视频过滤规则](#视频过滤规则) · [开发](#开发) · [与上游同步](#与上游同步)

</div>

> [!NOTE]
> 本仓库是 [WhiteSevs/TamperMonkeyScript](https://github.com/WhiteSevs/TamperMonkeyScript) 中 `scripts-vite/抖音优化` 的**独立二开版本**。原仓库的共享组件（`script-components/`）、本地库（`lib/`）与构建脚本已内联到当前仓库，可独立安装依赖、开发与构建；构建产物直接提交在 `scripts-vite/抖音优化/dist/`，可通过 Release、raw 或 jsDelivr 安装。

> [!TIP]
> 并非所有功能默认开启：点击用户脚本管理器图标 → 脚本菜单 → **⚙ 设置**（移动端页面为 **⚙ 移动端设置**），在设置面板中按需开启。PC 面板分为「通用 / 视频 / 推荐 / 搜索 / 直播 / 关注 / 用户 / 聊天 / 热点榜」，移动端页面使用「移动端设置」。

## 功能特性

### 视频过滤

- 基于视频属性的规则过滤：字符串按正则匹配，数值支持 `>`、`>=`、`=`、`<=`、`<` 比较，布尔值支持 `true` / `false`。
- 单条规则可多选属性（任一命中即命中该条件），并可追加多组「额外属性」（需同时满足）。
- 规则可限定生效作用域：所有、精选、推荐、关注、朋友、搜索、用户主页、混合信息、相关推荐。
- 支持自定义函数判断（可异步、可使用 `this.httpx` 请求外部接口），支持「仅显示被过滤的视频」调试模式。
- 规则支持导入 / 导出，可添加 `{...}` 按钮查看解析后的视频信息。

### 界面净化

- **通用**：登录弹窗、左侧导航栏及其子项、顶部右侧菜单、通知 / 消息 / 投稿 / 壁纸等入口、搜索框 / 搜索按钮 / 搜索建议 / 猜你想搜 / 抖音热点、悬浮提示。
- **视频**：右侧工具栏、底部播放器组件、视频信息、右键菜单、展开评论按钮、搜索悬浮栏、网页全屏关闭按钮、购物信息、弹幕、评论区各区域等，可细化到单个按钮。
- **直播**：礼物栏、礼物特效、福袋、小黄车、聊天室、贵宾席、等级 / 粉丝牌图标、播放器组件、底部遮挡区域等。
- **搜索**：搜索结果类型（综合 / 视频 / 用户 / 直播）、视频显示样式（单列 / 双列）、AI 问一问 / AI 回答、侧边栏、筛选等。
- **推荐 / 关注 / 用户 / 聊天 / 热点榜**：推荐页禁止自动播放、禁用视频满意评价、`[beta]` 随机用户画像；关注页屏蔽直播闪烁头像；用户主页显示 UID、收藏音乐下载、用户信息 / 作品 / 推荐 / 喜欢区块屏蔽；聊天页自动续火花；右侧抖音热榜屏蔽。

### 播放增强

- **清晰度**：优先使用所选清晰度，当前视频不支持时自动降到可用档位；可解锁 2K / 4K 画质选项。
- **沉浸模式**：无 / 隐藏底部信息区域和右侧工具栏 / 全部 / 鼠标进入显示。
- **播放控制**：自动进入网页全屏、双击 video 动作（点赞 / 网页全屏 / 全屏）、倍速播放（固定倍速与快捷键）、`object-fit` 覆盖、自定义视频与评论区背景色。
- **播放体验**：解除视频文案复制限制、收藏夹显示滚动条、评论区时间可跳转、显示点赞 / 评论 / 收藏 / 分享具体数量、监听并关闭「长时间无操作，已暂停播放」弹窗、修改复制链接内容。
- **解析下载**：视频解析、底部添加下载按钮、下载重命名弹窗、自定义视频 / 图片与音乐下载文件名。

### 手机模式

- 在 PC 浏览器中启用移动端竖屏布局。
- 自适应评论区（竖屏时视频与评论区上下分屏）、修复进度条拖拽、手势返回关闭评论区。

### 快捷键与直播

- **快捷键**：自定义通用 / 视频 / 直播快捷键；可逐项禁用抖音原生快捷键（点赞、评论、清屏、连播、关注等）。
- **直播**：禁止自动播放、自动进入网页全屏、自动关闭聊天室、禁用滚轮切换直播间、显示在线观众具体人数、单击 / 双击 video 动作、聊天室消息过滤（送礼信息、福袋口令、emoji / 图片、信息播报）、自定义直播快捷键。

### 其它

- **移动端分享页**：适配 `m.douyin.com` / `www.iesdouyin.com` 的视频、用户、笔记、话题、音乐分享页，支持覆盖点击事件与屏蔽指定元素（在「⚙ 移动端设置」中配置）。
- **通用**：伪装登录（实验性，部分区域可能失效）、`initial-scale=1`、移除 `apple-itunes-app`、`/home` → `/` 重定向、新标签页打开搜索结果、收缩左侧导航栏、监听 Router 改变、`[beta]` 禁止上报观看记录、移除 `__ac__` Cookie、Toast 配置。

## 安装

### 从 Release 安装（推荐）

1. 安装用户脚本管理器：[Tampermonkey](https://www.tampermonkey.net/) / [Violentmonkey](https://violentmonkey.github.io/) / [ScriptCat](https://scriptcat.org/) / Safari 的 [Stay](https://apps.apple.com/cn/app/stay-for-safari/id1591620171)。
2. 打开 [Releases](https://github.com/G1oow/Douyin-optimization/releases)，下载 `抖音优化.user.js`（可读版）或 `抖音优化.min.user.js`（压缩版）。
3. 将下载的脚本拖入管理器的脚本列表（或新建脚本后粘贴内容）。

`.meta.js` / `.min.meta.js` 是元数据文件，不需要安装。

### 通过链接安装

| 版本 | jsDelivr | GitHub Raw |
| --- | --- | --- |
| 普通版 | [抖音优化.user.js](https://cdn.jsdelivr.net/gh/G1oow/Douyin-optimization@main/scripts-vite/%E6%8A%96%E9%9F%B3%E4%BC%98%E5%8C%96/dist/%E6%8A%96%E9%9F%B3%E4%BC%98%E5%8C%96.user.js) | [抖音优化.user.js](https://raw.githubusercontent.com/G1oow/Douyin-optimization/main/scripts-vite/%E6%8A%96%E9%9F%B3%E4%BC%98%E5%8C%96/dist/%E6%8A%96%E9%9F%B3%E4%BC%98%E5%8C%96.user.js) |
| 压缩版 | [抖音优化.min.user.js](https://cdn.jsdelivr.net/gh/G1oow/Douyin-optimization@main/scripts-vite/%E6%8A%96%E9%9F%B3%E4%BC%98%E5%8C%96/dist/%E6%8A%96%E9%9F%B3%E4%BC%98%E5%8C%96.min.user.js) | [抖音优化.min.user.js](https://raw.githubusercontent.com/G1oow/Douyin-optimization/main/scripts-vite/%E6%8A%96%E9%9F%B3%E4%BC%98%E5%8C%96/dist/%E6%8A%96%E9%9F%B3%E4%BC%98%E5%8C%96.min.user.js) |

链接指向 `main` 分支 `scripts-vite/抖音优化/dist/` 下的最新构建产物。

> [!IMPORTANT]
> - 建议使用浏览器扩展版用户脚本管理器：扩展版 API 更完整，非扩展环境可能遇到跨域、脚本冲突等问题。
> - Chrome / Edge 在 Manifest V3 下，需要按管理器的说明开启「开发者模式」或「允许用户脚本」后，脚本才能注入运行。
> - 脚本匹配 `*://*.douyin.com/*` 与 `*://*.iesdouyin.com/*`，并排除 `creator.douyin.com`。

## 视频过滤规则

入口：**设置 → 视频 → 过滤器**，先开启「启用」，再点击「视频过滤规则」管理规则；支持「规则导入 / 规则导出」。

### 规则字段

| 字段 | 说明 |
| --- | --- |
| 启用 | 是否启用该规则 |
| 规则名称 | 规则标识（必填） |
| 作用域 | 规则生效的位置，可多选；`所有` 表示全部作用域 |
| 属性名 | 参与匹配的视频属性，可多选；同一条件内任一属性命中即命中 |
| 是否使用自定义函数处理 | 开启后「属性值」作为函数体执行，返回值必须为 `boolean` |
| 属性值 | 关闭自定义函数时的匹配值（正则 / 比较符 / 布尔文本） |
| 备注 | 备注文本 |

点击「添加额外属性」可追加一组属性条件，追加的条件需要与主条件**同时满足**。

### 可用属性

| 属性名 | 类型 | 描述 |
| --- | --- | --- |
| awemeId | string | 视频 ID |
| nickname | string | 作者名称 |
| createTime | number | 发布时间（毫秒时间戳） |
| uid | string | 作者的 UID |
| desc | string | 视频文案 |
| originDesc | string | 去除 `#话题` 的视频文案（不在属性下拉中，可在自定义函数中读取） |
| width | number | 视频宽度 |
| height | number | 视频高度 |
| textExtra | string[] | 话题（如 `#话题`） |
| videoTag | string[] | 视频标签 |
| videoTagId | string[] | 视频标签 ID |
| suggestWord | string[] | 建议关键词 |
| musicAlbum | string | 背景音乐专辑名 |
| musicAuthor | string | 背景音乐作者 |
| musicDuration | number | 背景音乐播放时长 |
| musicTitle | string | 背景音乐标题（如 `@xxx创作的原声`） |
| musicUrl | string | 背景音乐播放地址 |
| musicBackUrlList | string[] | 背景音乐备用播放地址 |
| authorAccountCertInfo | string | 作者认证信息（如「剧情创作者、娱乐视频自媒体」） |
| authorCustomVerify | string | 作者自定义认证信息 |
| authorEnterpriseVerifyReason | string | 作者企业认证信息（如「腾讯视频动漫官方账号」） |
| riskInfoContent | string | 风险提示内容（如「作者声明：虚构演绎，仅供娱乐」） |
| seriesInfoName | string | 系列信息名称（如「短剧 · 当xxxx」） |
| seriesInfoContentTypes | string[] | 系列内容类型（如「搞笑」「喜剧」） |
| mixInfoName | string | 混合信息名称 |
| mixInfoDesc | string | 混合信息描述 |
| collectCount | number | 收藏数量 |
| commentCount | number | 评论数量 |
| diggCount | number | 点赞数量 |
| shareCount | number | 分享数量 |
| duration | number | 视频时长（毫秒） |
| liveStreamRoomId | string | 直播间房间号 |
| liveStreamRoomTitle | string | 直播间标题 |
| liveStreamNickName | string | 直播间主播昵称 |
| liveStreamRoomUserCount | number | 直播间人数 |
| liveStreamRoomDynamicSpliceLabel | string | 直播间标签 |
| productId | string | 产品 ID（付费视频存在；专属会员视频不存在） |
| productTitle | string | 产品标题 |
| isFollow | boolean | 是否已关注该用户 |
| isLive | boolean | 是否是直播 |
| isAds | boolean | 是否是广告 |
| isSeriesInfo | boolean | 是否是系列信息（如短剧） |
| isMixInfo | boolean | 是否是混合信息（如合集、短剧） |
| isPicture | boolean | 是否是图文 |
| isProduct | boolean | 是否是产品（付费视频、专属会员视频） |
| videoBitRateList | object[] | 视频码率列表，建议使用自定义函数处理 |
| pictureList | object[] | 图文图片列表，建议使用自定义函数处理 |

### 匹配方式

- **string / string[]**：按正则表达式匹配（底层使用 `String.prototype.match`）；数组属性任一元素匹配即命中。注意转义正则元字符（例如 `\.`、`\+`、`\?`）。
- **number**：必须使用比较符 `>`、`>=`、`=`、`<=`、`<` 加数字（示例：`>=10000`、`<180000`），其他写法会被忽略。
- **boolean**：填写 `true` 或 `false`。
- **object[]**（`videoBitRateList`、`pictureList`）：请开启「是否使用自定义函数处理」。

### 自定义函数

开启「是否使用自定义函数处理」后，「属性值」中的内容会作为函数体执行，支持 `await`：

- 参数 `data`：`ruleKey`（当前属性名）、`transformAwemeInfo`（解析后的视频信息，字段见上表）、`awemeInfo`（接口返回的原始视频信息）。
- `this` 上可用：`utils`、`DOMUtils`、`httpx`、`Qmsg`、`pops`、`log`、`window`、`unsafeWindow`。
- 返回值必须为 `boolean`（或 `Promise<boolean>`）：`true` 屏蔽该视频，`false` 不屏蔽。

```js
// 屏蔽广告视频
return !!data.transformAwemeInfo.isAds;
```

```js
// 屏蔽文案中包含「电影」或「解说」的视频
const desc = data.transformAwemeInfo.desc;
return typeof desc === "string" && /电影|解说/.test(desc);
```

```js
// 屏蔽时长小于 3 分钟的视频
const duration = data.transformAwemeInfo.duration;
return typeof duration === "number" && duration < 3 * 60 * 1000;
```

```js
// 屏蔽不包含 1080P 清晰度的视频
const bitRateList = data.transformAwemeInfo.videoBitRateList;
if (!Array.isArray(bitRateList)) return false;
return !bitRateList.some((item) => item?.gearName?.includes?.("1080"));
```

```js
// 通过外部接口判断（可使用 await 与 this.httpx）
const response = await this.httpx.post("https://example.com/api/filter", {
  data: { transformAwemeInfo: JSON.stringify(data.transformAwemeInfo) },
});
if (!response.data?.status) {
  this.log.error("请求失败");
  return false;
}
const result = this.utils.toJSON(response.data.data);
return !!result?.isFilter;
```

> [!WARNING]
> 自定义函数拥有与脚本相同的权限，可访问网络与页面数据。使用他人提供的规则前，请先确认其内容安全。

## 开发

### 环境要求

- Node.js ≥ 22.13.0
- pnpm ≥ 9.14.0（`packageManager` 为 `pnpm@10.17.1`）

### 常用命令

| 命令 | 说明 |
| --- | --- |
| `pnpm install` | 安装依赖 |
| `pnpm dev` | 类型检查 + 启动本地开发服务器（热更新） |
| `pnpm build` | 格式化 → 类型检查 → 构建普通版 → 格式化产物 |
| `pnpm build:min` | 同上，仅构建压缩版 |
| `pnpm build:all` | 构建普通版 + 压缩版 |
| `pnpm build:watch` | 监听源码并构建 |
| `pnpm check` | 格式化 + 类型检查 |
| `pnpm format` / `pnpm format:dist` | 仅格式化源码 / 仅格式化产物 |

> [!WARNING]
> 构建必须通过 `pnpm build*` 等脚本触发。直接执行 `npx vite build` 会因缺少 `npm_lifecycle_event` 让 `vite-plugin-env-command` 抛出 `npm_config_argv is not defined`。

### 目录结构

```
.
├─ scripts-vite/抖音优化/         # 脚本子包（唯一的业务源码）
│  ├─ src/                       # entrance.ts、main/、m-main/、setting/、hook/、api/、router/、utils/
│  ├─ types/                     # 站点数据类型
│  ├─ vite.config.ts             # 构建配置（userscript 元数据）
│  └─ dist/                      # 构建产物（提交入库）
├─ script-components/components/ # 跨脚本共享组件与 Vite 基础配置
├─ lib/                          # 构建期本地库（CoverUMD、Utils、DOMUtils、pops、Qmsg、Element-Plus、DataPaging）
├─ vite.utils.mts                # 构建期工具
├─ package.json                  # 根脚本（转发到脚本子包）
└─ .github/workflows/            # ci.yml、release.yml
```

> [!IMPORTANT]
> 目录层级是硬约束：`script-components/components` 必须位于仓库根的第二层，`lib/` 与 `vite.utils.mts` 必须位于仓库根。`script-components/components/vite.config.base.mts` 与 `tsconfig.base.json` 中使用了固定的相对路径（`./../../lib`、`./../../vite.utils.mjs`、`rootDir: "./../../"`），挪动层级会同时破坏别名与 TS 根目录推导。

### 构建产物与版本号

- 产物位于 `scripts-vite/抖音优化/dist/`：`抖音优化.user.js`、`抖音优化.min.user.js`、`抖音优化.meta.js`、`抖音优化.min.meta.js`；本地调试产物 `*.meta.local.user.js` 已被忽略、不入库。
- `@version` 由构建脚本自动生成 / 递增，格式为 `yyyy.MM.dd[.HH]`（读取 git 历史中 `dist/抖音优化.meta.js` 的上一个版本）。**不要手动修改 `dist/` 中的版本号**。
- `dist/` 中的构建产物随源码一起提交，便于通过 raw / jsDelivr 直接安装。

### CI 与发版

- [`.github/workflows/ci.yml`](.github/workflows/ci.yml)：push 到 `dev` / `main`、PR 到 `dev` / `main` 时执行格式检查 → `vue-tsc --noEmit` → `pnpm build:all`，不上传产物。
- [`.github/workflows/release.yml`](.github/workflows/release.yml)：推送 `v*` tag 时构建普通版与压缩版 → 从 `dist/抖音优化.meta.js` 读取 `@version` → 把 `scripts-vite/抖音优化/dist` 提交回 `main` → 创建或更新 GitHub Release 并上传 `抖音优化.user.js`、`抖音优化.min.user.js`、`抖音优化.meta.js`、`抖音优化.min.meta.js`。
- 分支流程：`dev` 为日常开发分支（修改直接提交并推送），`main` 为稳定 / 发布分支；`dev` 通过 PR 合入 `main`，发版 tag 打在 `main` 上。

```bash
git tag v2026.12.22
git push origin v2026.12.22
```

tag 需指向 `main` 上的提交，否则回写 `dist` 会失败。tag 只是发布标记，实际用户脚本版本号由构建脚本生成（建议 tag 与日期版本保持一致）。workflow 用 `GITHUB_TOKEN` 回写 `main` 的提交不会再次触发 CI。

## 与上游同步

- 上游：[WhiteSevs/TamperMonkeyScript](https://github.com/WhiteSevs/TamperMonkeyScript) 的 `scripts-vite/抖音优化`，本仓库最初导入自提交 `d72ea4b6ad763137d5983f121de4301cd15e280a`。
- 本仓库的工程化调整：内联共享组件与本地库为自包含单脚本工程；根 `package.json` 提供转发到脚本子包的构建脚本；修复 Linux 构建兼容（`importName: "element-plus"`、显式 `gitProjectPath`）与 `changeCommentToBottom` 调用目标；新增 GitHub Actions 校验与 tag 发版流程。
- 对照或同步上游时，按需临时拉取，不修改远端配置：

```bash
git fetch https://github.com/WhiteSevs/TamperMonkeyScript.git d72ea4b6ad763137d5983f121de4301cd15e280a
git diff FETCH_HEAD -- scripts-vite/抖音优化
```

只同步脚本目录到工作区：

```bash
git checkout FETCH_HEAD -- scripts-vite/抖音优化
```

如需更新共享基础设施，从上游仓库对应路径获取 `lib/`、`script-components/`、`vite.utils.mts`、`.oxfmtrc.jsonc`，并保持 `lib/` 与 `script-components/` 位于仓库根的第二层。

## 致谢

- [WhiteSevs/TamperMonkeyScript](https://github.com/WhiteSevs/TamperMonkeyScript)：原脚本「抖音优化」及共享组件、工具链。
- 脚本引用的第三方库：`@whitesev/utils`、`@whitesev/domutils`、`@whitesev/pops`、`Qmsg` 等。
- 原 README 中的规则说明与示例（已按当前代码更新）。

本项目基于 GPL-3.0-only 许可，详见 [LICENSE](LICENSE)。
