import { DouYin } from "@/main/DouYin";
import { Panel } from "@components/setting/panel";
import { PanelContent } from "@components/setting/panel-content";
import { PanelGeneralConfig } from "./setting/view/general";
import { PanelVideoConfig } from "./setting/view/video";
import { PanelSearchConfig } from "./setting/view/search";
import { PanelLiveConfig } from "./setting/view/live";
import { PanelUserConfig } from "./setting/view/user";
import { PanelRecommendConfig } from "./setting/view/recommend";
import { PanelFollowrConfig } from "./setting/view/follow";
import { PanelHotConfig } from "./setting/view/hot";
import { PanelChatConfig } from "./setting/view/chat";
import { ApiConfig } from "./api/ApiConfig";
import { ScriptUpdate } from "@/utils/ScriptUpdate";
import { PanelMenu } from "@components/setting/panel-menu";

PanelContent.addContentConfig([
  PanelGeneralConfig,
  PanelVideoConfig,
  PanelRecommendConfig,
  PanelSearchConfig,
  PanelLiveConfig,
  PanelFollowrConfig,
  PanelUserConfig,
  PanelChatConfig,
  PanelHotConfig,
]);
PanelMenu.addMenuOption({
  key: "dy-check-update",
  text: "🔄 检查更新",
  autoReload: false,
  isStoreValue: false,
  showText(text) {
    return text;
  },
  callback: async () => {
    await ScriptUpdate.checkUpdate();
  },
});
Panel.init();
DouYin.init();
ApiConfig;
