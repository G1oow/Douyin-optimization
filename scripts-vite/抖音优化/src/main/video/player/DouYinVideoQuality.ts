import { log, utils } from "@/env";
import { DouYinElementUtil } from "@/utils/DouYinElementUtil";
import { unsafeWindow } from "ViteGM";

/**
 * 清晰度档位预设（与抖音页面枚举保持一致）
 */
type DouYinQualityPreset = {
  /**
   * 播放器 definition 枚举值
   */
  definition: number;
  /**
   * 清晰度按钮显示的档位标识
   */
  gearClarity: string;
  /**
   * 默认清晰度值
   */
  qualityType: number;
  /**
   * 清晰度名称
   */
  gearName: string;
  /**
   * 清晰度档位
   */
  gearType: number;
};

type DouYinDefinitionUrl = {
  src?: string;
  isBackup?: boolean;
  [key: string]: unknown;
};

type DouYinDefinitionOption = {
  definition: number;
  gearName?: string;
  qualityType?: number;
  bitrate?: number;
  size?: number;
  duration?: number;
  width?: number;
  height?: number;
  isH265?: number;
  mediaType?: string;
  vid?: string;
  file_id?: string;
  url: DouYinDefinitionUrl[];
  /**
   * 供播放器原生切档方法使用的完整档位对象
   */
  item: Record<string, unknown>;
};

type DouYinQualityTarget = {
  definition: number;
  option: DouYinDefinitionOption;
  preset: DouYinQualityPreset;
};

type DouYinPlayerConfig = {
  vid?: string;
  userSelectDefinition?: number;
  definition?: {
    list?: unknown;
  };
  shared?: {
    definition?: {
      list?: unknown;
      userSelectDefinition?: number;
    };
  };
  [key: string]: unknown;
};

type DouYinPlayerLike = {
  playerId?: string | number;
  definitionList?: unknown;
  videoList?: unknown;
  curDefinition?: unknown;
  curClarity?: string;
  config?: DouYinPlayerConfig;
  video?: unknown;
  root?: unknown;
  changeDefinition?: (to: unknown, from: unknown) => unknown;
  seamlessSwitch?: (options: unknown) => unknown;
  getPlugin?: (name: string) => unknown;
  emit?: (event: string, payload?: unknown) => unknown;
  [key: string]: unknown;
};

type ReactFiberLike = {
  memoizedProps?: unknown;
  memoizedState?: unknown;
  return?: ReactFiberLike | null;
  [key: string]: unknown;
};

type QualitySession = {
  disposed: boolean;
  timers: Map<number, () => void>;
};

type DouYinVideoQualityApplyOptions = {
  clickFallback?: (gearName: string) => boolean;
};

const MANUAL_SWITCH_KEY = "MANUAL_SWITCH";
const VERIFY_INTERVAL_MS = 150;
const VERIFY_TIMEOUT_MS = 8000;
const READY_RETRY_INTERVAL_MS = 300;
const READY_RETRY_MAX = 20;
const DISPLAY_RESYNC_DELAY_MS = 1000;
const NATIVE_SWITCH_ATTEMPTS = 2;
const NATIVE_SWITCH_RETRY_DELAY_MS = 1500;

/**
 * 清晰度从高到低排序（definition 枚举值）
 */
const QUALITY_ORDER = [-3, -2, -1, 1, 2, 3, 4];

/**
 * 按 definition 枚举值维护的档位预设
 */
const QUALITY_PRESETS: Record<number, DouYinQualityPreset> = {
  [-3]: { definition: -3, gearClarity: "30", qualityType: 72, gearName: "超清4K HDR", gearType: -3 },
  [-2]: { definition: -2, gearClarity: "20", qualityType: 72, gearName: "超清 4K", gearType: -2 },
  [-1]: { definition: -1, gearClarity: "10", qualityType: 7, gearName: "超清 2K", gearType: -1 },
  [1]: { definition: 1, gearClarity: "5", qualityType: 1, gearName: "高清 1080P", gearType: 1 },
  [2]: { definition: 2, gearClarity: "4", qualityType: 10, gearName: "高清 720P", gearType: 2 },
  [3]: { definition: 3, gearClarity: "3", qualityType: 20, gearName: "标清 540P", gearType: 3 },
  [4]: { definition: 4, gearClarity: "2", qualityType: 21, gearName: "极速", gearType: 4 },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isElement(value: unknown): value is Element {
  return (
    isRecord(value) &&
    value["nodeType"] === 1 &&
    typeof value["contains"] === "function" &&
    typeof value["querySelector"] === "function"
  );
}

function isVideoElement(value: unknown): value is HTMLVideoElement {
  return isElement(value) && value.tagName === "VIDEO";
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const result = Number(value);
    return Number.isFinite(result) ? result : null;
  }
  return null;
}

function isDouYinPlayer(value: unknown): value is DouYinPlayerLike {
  if (!isRecord(value)) return false;
  const hasDefinitionList = Array.isArray(value["definitionList"]);
  const hasCurDefinition = "curDefinition" in value;
  const hasSwitchMethod =
    typeof value["changeDefinition"] === "function" || typeof value["seamlessSwitch"] === "function";
  return (
    (hasSwitchMethod && (hasDefinitionList || hasCurDefinition || isRecord(value["config"]))) ||
    (hasDefinitionList && hasCurDefinition)
  );
}

function getPlayerVideoElement(player: DouYinPlayerLike, fallback?: HTMLVideoElement | null): HTMLVideoElement | null {
  const video = player.video;
  if (isVideoElement(video)) return video;
  const root = player.root;
  if (isElement(root)) {
    const videoInRoot = root.querySelector("video");
    if (isVideoElement(videoInRoot)) return videoInRoot;
  }
  return fallback ?? null;
}

/**
 * 判断播放器是否对应当前视频元素
 *
 * + true：播放器明确对应当前视频
 * + false：播放器对应的是其它视频
 * + null：播放器上缺少 video / root 引用，无法判断
 */
function playerMatchesVideo(player: DouYinPlayerLike, $video: HTMLVideoElement): boolean | null {
  const playerVideo = player.video;
  if (isElement(playerVideo)) {
    if (playerVideo === $video) return true;
    return playerVideo.contains($video) || $video.contains(playerVideo);
  }
  const root = player.root;
  if (isElement(root)) {
    if (root === $video) return true;
    return root.contains($video);
  }
  return null;
}

function toMatchingPlayer(candidate: unknown, $video: HTMLVideoElement): DouYinPlayerLike | null {
  if (!isDouYinPlayer(candidate)) return null;
  const matches = playerMatchesVideo(candidate, $video);
  if (matches === false) return null;
  if (matches === true) return candidate;
  if (typeof candidate.changeDefinition === "function" || typeof candidate.seamlessSwitch === "function")
    return candidate;
  return null;
}

function extractPlayerFromProps(props: unknown, $video: HTMLVideoElement): DouYinPlayerLike | null {
  if (!isRecord(props)) return null;
  const candidates: unknown[] = [
    props["player"],
    props["xgCase"],
    props["playerInstance"],
    props["xgplayer"],
    props["value"],
  ];
  const value = props["value"];
  if (isRecord(value)) {
    candidates.push(value["player"], value["xgCase"], value["playerInstance"], value["xgplayer"]);
  }
  for (const candidate of candidates) {
    const player = toMatchingPlayer(candidate, $video);
    if (player) return player;
  }
  return null;
}

function extractPlayerFromState(state: unknown, $video: HTMLVideoElement): DouYinPlayerLike | null {
  let current = state;
  let count = 0;
  while (isRecord(current) && count < 20) {
    const element = current["element"];
    if (isRecord(element)) {
      const player = extractPlayerFromProps(element["props"], $video);
      if (player) return player;
    }
    const hookValue = current["memoizedState"];
    if (hookValue !== state) {
      const player = toMatchingPlayer(hookValue, $video);
      if (player) return player;
    }
    const next = current["next"];
    if (!isRecord(next) || next === current) break;
    current = next;
    count++;
  }
  return null;
}

function walkFiber(start: ReactFiberLike, $video: HTMLVideoElement): DouYinPlayerLike | null {
  let current: ReactFiberLike | null = start;
  let depth = 0;
  const seen = new Set<ReactFiberLike>();
  while (current && depth < 80 && !seen.has(current)) {
    seen.add(current);
    const playerFromProps = extractPlayerFromProps(current.memoizedProps, $video);
    if (playerFromProps) return playerFromProps;
    const playerFromState = extractPlayerFromState(current.memoizedState, $video);
    if (playerFromState) return playerFromState;
    current = isRecord(current.return) ? (current.return as unknown as ReactFiberLike) : null;
    depth++;
  }
  return null;
}

function findPlayerByFiber($video: HTMLVideoElement): DouYinPlayerLike | null {
  const elements: Element[] = [$video];
  const container = $video.closest(".xgplayer, .douyin-player, .basePlayerContainer");
  if (container && !elements.includes(container)) {
    elements.push(container);
  }
  for (const element of elements) {
    let react: ReturnType<typeof utils.getReactInstance>;
    try {
      react = utils.getReactInstance(element as HTMLElement);
    } catch {
      continue;
    }
    if (!react) continue;
    const fiber = react.reactFiber as unknown;
    if (isRecord(fiber)) {
      const player = walkFiber(fiber as unknown as ReactFiberLike, $video);
      if (player) return player;
    }
    const containerFiber = react.reactContainer as unknown;
    if (isRecord(containerFiber)) {
      const player = walkFiber(containerFiber as unknown as ReactFiberLike, $video);
      if (player) return player;
    }
  }
  return null;
}

function getWindowPlayer(): DouYinPlayerLike | null {
  try {
    const player = (unsafeWindow as unknown as { player?: unknown }).player;
    return isDouYinPlayer(player) ? player : null;
  } catch {
    return null;
  }
}

function getActivePlayer($video: HTMLVideoElement): DouYinPlayerLike | null {
  const windowPlayer = getWindowPlayer();
  if (windowPlayer && playerMatchesVideo(windowPlayer, $video) === true) {
    return windowPlayer;
  }
  return findPlayerByFiber($video);
}

function getDefinitionListRaw(player: DouYinPlayerLike): unknown[] {
  const direct = player.definitionList;
  if (Array.isArray(direct) && direct.length > 0) return direct;
  const config = player.config;
  if (isRecord(config)) {
    const definition = config["definition"];
    if (isRecord(definition)) {
      const list = definition["list"];
      if (Array.isArray(list) && list.length > 0) return list;
    }
    const shared = config["shared"];
    if (isRecord(shared)) {
      const sharedDefinition = shared["definition"];
      if (isRecord(sharedDefinition)) {
        const list = sharedDefinition["list"];
        if (Array.isArray(list) && list.length > 0) return list;
      }
    }
  }
  return Array.isArray(direct) ? direct : [];
}

function normalizeUrlList(raw: unknown): DouYinDefinitionUrl[] {
  if (typeof raw === "string") {
    const src = raw.trim();
    return src ? [{ src }] : [];
  }
  if (!Array.isArray(raw)) return [];
  const result: DouYinDefinitionUrl[] = [];
  for (const entry of raw) {
    if (typeof entry === "string") {
      const src = entry.trim();
      if (src) result.push({ src });
      continue;
    }
    if (!isRecord(entry)) continue;
    const src =
      typeof entry["src"] === "string" && entry["src"] !== ""
        ? entry["src"]
        : typeof entry["url"] === "string" && entry["url"] !== ""
          ? entry["url"]
          : "";
    if (src) result.push({ ...entry, src } as DouYinDefinitionUrl);
  }
  return result;
}

function normalizeDefinitionOption(raw: unknown): DouYinDefinitionOption | null {
  if (!isRecord(raw)) return null;
  const mediaType = typeof raw["mediaType"] === "string" ? raw["mediaType"] : undefined;
  if (mediaType === "audio") return null;
  if (raw["isBackup"] === true) return null;
  const definition = asNumber(raw["definition"]);
  if (definition == null) return null;
  const url = normalizeUrlList(raw["url"]);
  if (url.length === 0) return null;
  const rawGearName = raw["gearName"];
  const gearName = typeof rawGearName === "string" && rawGearName.trim() !== "" ? rawGearName : undefined;
  const option: DouYinDefinitionOption = {
    definition,
    gearName,
    qualityType: asNumber(raw["qualityType"]) ?? undefined,
    bitrate: asNumber(raw["bitrate"]) ?? asNumber(raw["realBitrate"]) ?? undefined,
    size: asNumber(raw["size"]) ?? undefined,
    duration: asNumber(raw["duration"]) ?? undefined,
    width: asNumber(raw["width"]) ?? undefined,
    height: asNumber(raw["height"]) ?? undefined,
    isH265: asNumber(raw["isH265"]) ?? undefined,
    mediaType,
    vid: typeof raw["vid"] === "string" ? raw["vid"] : undefined,
    file_id: typeof raw["file_id"] === "string" ? raw["file_id"] : undefined,
    url,
    item: { ...raw, url },
  };
  if (option.bitrate != null) {
    option.item["bitrate"] = option.bitrate;
  }
  return option;
}

function getVideoListGearNames(player: DouYinPlayerLike): Set<string> | null {
  const videoList = player.videoList;
  if (!Array.isArray(videoList) || videoList.length === 0) return null;
  const gearNames = new Set<string>();
  for (const entry of videoList) {
    if (!isRecord(entry)) continue;
    const gearName = entry["gearName"];
    if (typeof gearName === "string" && gearName !== "") {
      gearNames.add(gearName);
    }
  }
  return gearNames.size > 0 ? gearNames : null;
}

function getAvailableDefinitions(player: DouYinPlayerLike): DouYinDefinitionOption[] {
  const rawList = getDefinitionListRaw(player);
  const options: DouYinDefinitionOption[] = [];
  const seenDefinitions = new Set<number>();
  for (const raw of rawList) {
    const option = normalizeDefinitionOption(raw);
    if (!option) continue;
    if (seenDefinitions.has(option.definition)) continue;
    seenDefinitions.add(option.definition);
    options.push(option);
  }
  const videoGearNames = getVideoListGearNames(player);
  if (videoGearNames && options.some((option) => option.gearName != null)) {
    const filtered = options.filter((option) => option.gearName == null || videoGearNames.has(option.gearName));
    if (filtered.length > 0) return filtered;
  }
  return options;
}

function resolveTarget(qualityMode: number, definitions: DouYinDefinitionOption[]): DouYinQualityTarget | null {
  if (definitions.length === 0) return null;
  const available = new Map<number, DouYinDefinitionOption>();
  for (const option of definitions) {
    if (QUALITY_ORDER.includes(option.definition) && !available.has(option.definition)) {
      available.set(option.definition, option);
    }
  }
  if (available.size === 0) return null;
  const createTarget = (definition: number, option: DouYinDefinitionOption): DouYinQualityTarget => ({
    definition,
    option,
    preset: QUALITY_PRESETS[definition],
  });
  if (qualityMode === -3) {
    for (const definition of QUALITY_ORDER) {
      const option = available.get(definition);
      if (option) return createTarget(definition, option);
    }
    return null;
  }
  const preset = QUALITY_PRESETS[qualityMode];
  if (!preset) return null;
  const targetIndex = QUALITY_ORDER.indexOf(qualityMode);
  if (targetIndex < 0) return null;
  const exactOption = available.get(qualityMode);
  if (exactOption) return createTarget(qualityMode, exactOption);
  // 优先选择不高于目标档位的最高可用档位
  for (let index = targetIndex + 1; index < QUALITY_ORDER.length; index++) {
    const definition = QUALITY_ORDER[index];
    const option = available.get(definition);
    if (option) return createTarget(definition, option);
  }
  // 目标档位低于全部可用档位时，选择可用档位中最低的一档
  for (let index = QUALITY_ORDER.length - 1; index >= 0; index--) {
    const definition = QUALITY_ORDER[index];
    const option = available.get(definition);
    if (option) return createTarget(definition, option);
  }
  return null;
}

function getEffectivePreset(option: DouYinDefinitionOption, preset: DouYinQualityPreset): DouYinQualityPreset {
  const qualityType = option.qualityType != null && option.qualityType > 0 ? option.qualityType : preset.qualityType;
  return { ...preset, qualityType };
}

function getVideoDimensions(video: HTMLVideoElement | null): { width: number; height: number } | null {
  if (!video) return null;
  if (!video.videoWidth || !video.videoHeight) return null;
  return { width: video.videoWidth, height: video.videoHeight };
}

function matchesDimensions(option: DouYinDefinitionOption, video: HTMLVideoElement | null): boolean {
  if (option.width == null || option.height == null || option.width <= 0 || option.height <= 0) return true;
  const dimensions = getVideoDimensions(video);
  if (!dimensions) return false;
  return (
    (dimensions.width === option.width && dimensions.height === option.height) ||
    (dimensions.width === option.height && dimensions.height === option.width)
  );
}

function isDefinitionActive(
  player: DouYinPlayerLike,
  option: DouYinDefinitionOption,
  $video: HTMLVideoElement
): boolean {
  const curDefinition = player.curDefinition;
  const currentDefinition = isRecord(curDefinition) ? asNumber(curDefinition["definition"]) : null;
  if (currentDefinition !== option.definition) return false;
  const video = getPlayerVideoElement(player, $video);
  return matchesDimensions(option, video);
}

function sleep(session: QualitySession, ms: number): Promise<void> {
  return new Promise((resolve) => {
    if (session.disposed) {
      resolve();
      return;
    }
    const timerId = window.setTimeout(() => {
      session.timers.delete(timerId);
      resolve();
    }, ms);
    session.timers.set(timerId, resolve);
  });
}

async function waitForVerified(
  player: DouYinPlayerLike,
  $video: HTMLVideoElement,
  option: DouYinDefinitionOption,
  session: QualitySession,
  timeoutMs: number
): Promise<boolean> {
  const startTime = Date.now();
  while (!session.disposed) {
    if (isDefinitionActive(player, option, $video)) return true;
    if (Date.now() - startTime >= timeoutMs) return false;
    await sleep(session, VERIFY_INTERVAL_MS);
  }
  return false;
}

function setConfigUserSelect(player: DouYinPlayerLike, gearType: number) {
  try {
    const config = player.config;
    if (!isRecord(config)) return;
    config["userSelectDefinition"] = gearType;
    const shared = config["shared"];
    if (isRecord(shared)) {
      const sharedDefinition = shared["definition"];
      if (isRecord(sharedDefinition)) {
        sharedDefinition["userSelectDefinition"] = gearType;
      }
    }
  } catch {}
}

function writeManualSwitch(preset: DouYinQualityPreset) {
  try {
    const storage = unsafeWindow.sessionStorage;
    const raw = storage.getItem(MANUAL_SWITCH_KEY);
    let stored: Record<string, unknown> = {};
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as unknown;
        if (isRecord(parsed)) stored = parsed;
      } catch {}
    }
    storage.setItem(
      MANUAL_SWITCH_KEY,
      JSON.stringify({
        ...stored,
        gearClarity: preset.gearClarity,
        qualityType: preset.qualityType,
        gearName: preset.gearName,
        gearType: preset.gearType,
        done: 1,
      })
    );
  } catch {}
}

function isDisplaySynced(player: DouYinPlayerLike, preset: DouYinQualityPreset): boolean {
  try {
    if (player.curClarity !== preset.gearClarity) return false;
    const raw = unsafeWindow.sessionStorage.getItem(MANUAL_SWITCH_KEY);
    if (!raw) return false;
    const stored = JSON.parse(raw) as unknown;
    if (!isRecord(stored)) return false;
    return stored["gearClarity"] === preset.gearClarity && stored["gearType"] === preset.gearType;
  } catch {
    return false;
  }
}

function syncDisplay(player: DouYinPlayerLike, preset: DouYinQualityPreset) {
  try {
    player.curClarity = preset.gearClarity;
  } catch {}
  setConfigUserSelect(player, preset.gearType);
  writeManualSwitch(preset);
  try {
    const plugin = typeof player.getPlugin === "function" ? player.getPlugin("playclaritysettingplugin") : null;
    if (isRecord(plugin)) {
      const config = plugin["config"];
      const updateConfig = plugin["updateConfig"];
      if (isRecord(config) && isRecord(config["awemeInfo"]) && typeof updateConfig === "function") {
        updateConfig.call(plugin, { awemeInfo: { ...config["awemeInfo"] } });
      }
    }
  } catch {}
  try {
    if (typeof player.emit === "function") {
      player.emit("UpdateSyncText");
      player.emit("update_sync_text");
      player.emit("DefinitionChangeSuccess", { defination: preset.gearName, hack: false });
    }
  } catch {}
}

/**
 * 页面挂载/刷新可能清除或覆盖显示状态，延迟复查一次并补同步显示
 */
function scheduleDisplayResync(
  player: DouYinPlayerLike,
  $video: HTMLVideoElement,
  option: DouYinDefinitionOption,
  preset: DouYinQualityPreset,
  session: QualitySession
) {
  const timerId = window.setTimeout(() => {
    session.timers.delete(timerId);
    if (session.disposed) return;
    if (!isDefinitionActive(player, option, $video)) return;
    syncDisplay(player, preset);
  }, DISPLAY_RESYNC_DELAY_MS);
  session.timers.set(timerId, () => {});
}

function getConfigVid(player: DouYinPlayerLike): string {
  const config = player.config;
  if (isRecord(config)) {
    if (typeof config["vid"] === "string" && config["vid"] !== "") return config["vid"];
    const mediaInfo = config["mediaInfo"];
    if (isRecord(mediaInfo)) {
      const id = mediaInfo["vid"] ?? mediaInfo["id"];
      if (typeof id === "string" && id !== "") return id;
    }
    const awemeInfo = config["awemeInfo"];
    if (isRecord(awemeInfo) && typeof awemeInfo["awemeId"] === "string" && awemeInfo["awemeId"] !== "") {
      return awemeInfo["awemeId"];
    }
  }
  if (isRecord(player.curDefinition)) {
    const vid = player.curDefinition["vid"];
    if (typeof vid === "string") return vid;
  }
  return "";
}

function resolveActualPreset(
  player: DouYinPlayerLike,
  $video: HTMLVideoElement,
  definitions: DouYinDefinitionOption[]
): { preset: DouYinQualityPreset; option: DouYinDefinitionOption | null } | null {
  const video = getPlayerVideoElement(player, $video);
  const dimensions = getVideoDimensions(video);
  if (dimensions) {
    const matchedByDimension = definitions.find(
      (option) =>
        option.width != null &&
        option.height != null &&
        option.width > 0 &&
        option.height > 0 &&
        ((option.width === dimensions.width && option.height === dimensions.height) ||
          (option.width === dimensions.height && option.height === dimensions.width))
    );
    if (matchedByDimension) {
      const preset = QUALITY_PRESETS[matchedByDimension.definition];
      if (preset) return { preset, option: matchedByDimension };
    }
  }
  const curDefinition = player.curDefinition;
  const currentDefinition = isRecord(curDefinition) ? asNumber(curDefinition["definition"]) : null;
  if (currentDefinition != null) {
    const preset = QUALITY_PRESETS[currentDefinition];
    if (preset) {
      const option = definitions.find((item) => item.definition === currentDefinition) ?? null;
      return { preset, option };
    }
  }
  return null;
}

function summarizeDefinitions(definitions: DouYinDefinitionOption[]): string {
  return definitions
    .map((option) => {
      const label = option.gearName ?? "unknown";
      const size = option.width != null && option.height != null ? `${option.width}x${option.height}` : "?x?";
      return `${option.definition}:${label}:${size}`;
    })
    .join(", ");
}

function summarizeCurrent(player: DouYinPlayerLike, $video: HTMLVideoElement): string {
  const curDefinition = player.curDefinition;
  const currentDefinition = isRecord(curDefinition) ? asNumber(curDefinition["definition"]) : null;
  const currentGear =
    isRecord(curDefinition) && typeof curDefinition["gearName"] === "string" ? curDefinition["gearName"] : "";
  const dimensions = getVideoDimensions(getPlayerVideoElement(player, $video));
  const dimensionText = dimensions ? `${dimensions.width}x${dimensions.height}` : "unknown";
  return `definition=${currentDefinition ?? "?"}${currentGear ? `(${currentGear})` : ""} video=${dimensionText}`;
}

/**
 * 取播放器当前列表中的原始档位对象，保留 definition 的原始类型（部分视频为字符串），
 * 确保 changeDefinition 内部严格相等匹配生效
 */
function getNativeSwitchItem(player: DouYinPlayerLike, option: DouYinDefinitionOption): Record<string, unknown> {
  const candidateLists: unknown[] = [];
  const config = player.config;
  if (isRecord(config)) {
    const definition = config["definition"];
    if (isRecord(definition)) candidateLists.push(definition["list"]);
    const shared = config["shared"];
    if (isRecord(shared)) {
      const sharedDefinition = shared["definition"];
      if (isRecord(sharedDefinition)) candidateLists.push(sharedDefinition["list"]);
    }
  }
  candidateLists.push(player.definitionList);
  for (const list of candidateLists) {
    if (!Array.isArray(list)) continue;
    for (const entry of list) {
      if (!isRecord(entry)) continue;
      if (asNumber(entry["definition"]) !== option.definition) continue;
      if (entry["mediaType"] === "audio" || entry["isBackup"] === true) continue;
      if (normalizeUrlList(entry["url"]).length === 0) continue;
      return { ...entry };
    }
  }
  return option.item;
}
async function switchTo(
  player: DouYinPlayerLike,
  $video: HTMLVideoElement,
  target: DouYinQualityTarget,
  definitions: DouYinDefinitionOption[],
  options: DouYinVideoQualityApplyOptions,
  session: QualitySession
): Promise<boolean> {
  const option = target.option;
  const preset = getEffectivePreset(option, target.preset);
  if (isDefinitionActive(player, option, $video)) {
    syncDisplay(player, preset);
    return true;
  }
  const invokeNativeSwitch = (): boolean => {
    if (typeof player.changeDefinition === "function") {
      try {
        setConfigUserSelect(player, preset.gearType);
        player.changeDefinition(getNativeSwitchItem(player, option), player.curDefinition);
        return true;
      } catch (error) {
        log.warn("调用播放器 changeDefinition 失败", error);
        return false;
      }
    }
    if (typeof player.seamlessSwitch === "function") {
      try {
        setConfigUserSelect(player, preset.gearType);
        player.seamlessSwitch({
          url: void 0,
          urlList: option.url,
          mediaInfo: {
            size: option.size,
            bitrate: option.bitrate,
            duration: option.duration,
            id: option.vid ?? getConfigVid(player),
            file_id: option.file_id,
          },
        });
        try {
          player.curDefinition = option.item;
        } catch {}
        return true;
      } catch (error) {
        log.warn("调用播放器 seamlessSwitch 失败", error);
        return false;
      }
    }
    return false;
  };
  // 页面切换视频后可能继续校正默认档位，首次切档可能被覆盖，保留一次延时重试
  for (let attempt = 0; attempt < NATIVE_SWITCH_ATTEMPTS && !session.disposed; attempt++) {
    if (attempt > 0) {
      await sleep(session, NATIVE_SWITCH_RETRY_DELAY_MS);
      if (session.disposed) return false;
    }
    if (!invokeNativeSwitch()) break;
    const verified = await waitForVerified(player, $video, option, session, VERIFY_TIMEOUT_MS);
    if (verified) {
      syncDisplay(player, preset);
      log.info(`已切换视频清晰度到 ${preset.gearName}（definition=${option.definition}）`);
      return true;
    }
    if (session.disposed) return false;
  }
  if (options.clickFallback) {
    let clicked = false;
    try {
      clicked = options.clickFallback(preset.gearName);
    } catch (error) {
      log.warn("清晰度菜单点击兜底失败", error);
    }
    if (clicked) {
      const verified = await waitForVerified(player, $video, option, session, VERIFY_TIMEOUT_MS);
      if (verified) {
        syncDisplay(player, preset);
        log.info(`已通过清晰度菜单切换到 ${preset.gearName}（definition=${option.definition}）`);
        return true;
      }
    }
  }
  if (session.disposed) return false;
  log.warn(
    `切换视频清晰度失败：目标 ${preset.gearName}(definition=${option.definition})，` +
      `可用档位 [${summarizeDefinitions(definitions)}]，当前 ${summarizeCurrent(player, $video)}`
  );
  const actual = resolveActualPreset(player, $video, definitions);
  if (actual) {
    if (actual.option) {
      try {
        player.curDefinition = actual.option.item;
      } catch {}
    }
    syncDisplay(player, actual.preset);
  }
  return false;
}

export const DouYinVideoQuality = {
  $data: {
    activeCleanup: null as null | (() => void),
  },
  /**
   * 按播放器实际可播档位解析并切换清晰度，校验实际播放分辨率后再同步页面显示
   *
   * @param mode 设置面板保存的档位，-3 为默认最高画质，0 为智能，-999 为无
   * @param options 可选的回退方案（播放器原生方法不可用时点击清晰度菜单）
   */
  apply(mode: number, options: DouYinVideoQualityApplyOptions = {}): () => void {
    const qualityMode = Number(mode);
    if (!QUALITY_PRESETS[qualityMode]) {
      return () => {};
    }
    const self = this;
    if (self.$data.activeCleanup) {
      self.$data.activeCleanup();
    }
    const session: QualitySession = {
      disposed: false,
      timers: new Map(),
    };
    const state = {
      lastVideoEl: null as HTMLVideoElement | null,
      lastVid: "",
      doneKey: "",
      failedKey: "",
      displayResyncKey: "",
      retryCount: 0,
      retryTimerId: null as number | null,
      running: false,
      pending: false,
    };
    const mediaEvents = ["loadedmetadata", "playing", "loadeddata", "durationchange"];

    const trigger = (resetRetry: boolean) => {
      if (session.disposed) return;
      if (resetRetry) state.retryCount = 0;
      state.pending = true;
      if (!state.running) {
        processPending();
      }
    };

    const scheduleRetry = () => {
      if (session.disposed || state.retryTimerId != null || state.retryCount >= READY_RETRY_MAX) return;
      state.retryCount++;
      const timerId = window.setTimeout(() => {
        state.retryTimerId = null;
        session.timers.delete(timerId);
        if (session.disposed) return;
        state.pending = true;
        if (!state.running) processPending();
      }, READY_RETRY_INTERVAL_MS);
      state.retryTimerId = timerId;
      session.timers.set(timerId, () => {
        state.retryTimerId = null;
        state.pending = false;
      });
    };

    const onMediaEvent = (event: Event) => {
      if (!isVideoElement(event.target)) return;
      trigger(true);
    };

    const findCurrentVideoPlayer = () => {
      for (const { $el: $video } of DouYinElementUtil.getInViewVideo()) {
        if ($video.closest('[data-e2e="feed-live"]')) continue;
        const player = getActivePlayer($video);
        if (!player) continue;
        const definitions = getAvailableDefinitions(player);
        if (definitions.length === 0) continue;
        return { $video, player, definitions };
      }
      return null;
    };

    const processPending = async () => {
      if (session.disposed || state.running) return;
      state.running = true;
      try {
        while (!session.disposed && state.pending) {
          state.pending = false;
          const found = findCurrentVideoPlayer();
          if (!found) {
            scheduleRetry();
            continue;
          }
          state.retryCount = 0;
          const { $video, player, definitions } = found;
          const vid = getConfigVid(player);
          if (state.lastVideoEl !== $video || state.lastVid !== vid) {
            state.lastVideoEl = $video;
            state.lastVid = vid;
            state.doneKey = "";
            state.failedKey = "";
            state.displayResyncKey = "";
            state.retryCount = 0;
          }
          const target = resolveTarget(qualityMode, definitions);
          if (!target) {
            scheduleRetry();
            continue;
          }
          const targetKey = `${vid}|${qualityMode}|${target.definition}`;
          if (state.doneKey === targetKey) {
            const preset = getEffectivePreset(target.option, target.preset);
            if (isDefinitionActive(player, target.option, $video)) {
              if (!isDisplaySynced(player, preset)) {
                syncDisplay(player, preset);
              }
            } else {
              const actual = resolveActualPreset(player, $video, definitions);
              if (actual) {
                const actualPreset = actual.option ? getEffectivePreset(actual.option, actual.preset) : actual.preset;
                if (!isDisplaySynced(player, actualPreset)) {
                  syncDisplay(player, actualPreset);
                }
              }
            }
            continue;
          }
          if (state.failedKey === targetKey) {
            continue;
          }
          const success = await switchTo(player, $video, target, definitions, options, session);
          if (session.disposed) return;
          if (success) {
            state.doneKey = targetKey;
            state.failedKey = "";
            if (state.displayResyncKey !== targetKey) {
              state.displayResyncKey = targetKey;
              scheduleDisplayResync(
                player,
                $video,
                target.option,
                getEffectivePreset(target.option, target.preset),
                session
              );
            }
          } else {
            state.failedKey = targetKey;
          }
        }
      } finally {
        state.running = false;
      }
    };

    for (const eventName of mediaEvents) {
      document.addEventListener(eventName, onMediaEvent, true);
    }

    const cleanup = () => {
      if (session.disposed) return;
      session.disposed = true;
      for (const eventName of mediaEvents) {
        document.removeEventListener(eventName, onMediaEvent, true);
      }
      for (const [timerId, cancel] of [...session.timers]) {
        window.clearTimeout(timerId);
        cancel();
      }
      session.timers.clear();
      state.retryTimerId = null;
      state.pending = false;
      if (self.$data.activeCleanup === cleanup) {
        self.$data.activeCleanup = null;
      }
    };
    self.$data.activeCleanup = cleanup;
    trigger(true);
    return cleanup;
  },
};
