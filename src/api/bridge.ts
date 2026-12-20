import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";

export interface AliveResponse {
  pid: number;
  login: boolean;
  reachable: boolean;
}

export interface ConfigItem {
  key: string;
  name: string;
  label: string;
  description: string;
  valueType: string;
  value: string;
  defaultValue?: string | null;
  isAdvanced: boolean;
  enumValues?: string[] | null;
  min?: number | null;
  max?: number | null;
  keyCodes?: string[] | null;
  apiKey: string;
}

export interface ConfigPayload {
  mode: "online" | "offline";
  language: string;
  items: ConfigItem[];
}

export interface SaveConfigItem {
  apiKey: string;
  cfgKey: string;
  section: string;
  value: string;
}

export interface SaveResult {
  succeeded: number;
  failed: { key: string; message: string }[];
}

export interface SkinEntry {
  id: string;
  name: string;
  subName?: string | null;
}

export interface SkinsDatabase {
  loaded: boolean;
  categories: Record<string, SkinEntry[]>;
}

export interface BgStatRecord {
  time: string;
  duo: boolean;
  place: number;
  ratingBefore: number;
  ratingAfter: number;
  delta: number;
  uncertain: boolean;
  synced: boolean;
  hero: string;
}

export interface GameInfo {
  gamePath: string;
  gameDir: string;
  hasNonAsciiPath: boolean;
  bepinexInstalled: boolean;
  hsmodVersion?: string | null;
  cfgExists: boolean;
  modDataDir: string;
}

export interface ReleaseInfo {
  version: string;
  downloadUrl: string;
  assetName: string;
  size: number;
  sourceRepo: string;
}

export interface InstallOptions {
  gamePath: string;
  mode: "full" | "update_only";
  preserveConfig: boolean;
  mirrorPrefix: string;
}

export interface InstallProgress {
  step: string;
  percent: number;
  detail: string;
}

export interface ModTextureItem {
  fileName: string;
  fullPath: string;
  cardId: string;
  isSignature: boolean;
  size: number;
}

export interface AppUpdateInfo {
  currentVersion: string;
  latestVersion: string;
  hasUpdate: boolean;
  releaseNotes: string;
  releaseUrl: string;
  downloadUrl: string;
  assetName: string;
  size: number;
}

export const isTauri = (): boolean =>
  typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

// DEV-only in-memory mock state (completely tree-shaken out of production release builds!)
let mockReady: Promise<typeof import("../data/defaultMock")> | null = null;
let mockConfigStore: ConfigItem[] | null = null;
let mockHsSkinsCfg: string | null = null;
let mockTextures: ModTextureItem[] | null = null;
let mockInstallListeners: ((p: InstallProgress) => void)[] = [];
let mockAppUpdateListeners: ((p: InstallProgress) => void)[] = [];

async function getDevMock() {
  if (!import.meta.env.DEV) {
    throw new Error("Tauri desktop runtime is required.");
  }
  if (!mockReady) {
    mockReady = import("../data/defaultMock");
  }
  const mod = await mockReady;
  if (!mockConfigStore) mockConfigStore = mod.MOCK_CONFIG_ITEMS.map((i) => ({ ...i }));
  if (mockHsSkinsCfg === null) mockHsSkinsCfg = mod.MOCK_HSSKINS_CFG;
  if (!mockTextures) mockTextures = [...mod.MOCK_MOD_TEXTURES];
  return mod;
}

export const api = {
  async checkAlive(host: string, port: string): Promise<AliveResponse> {
    if (isTauri()) {
      return invoke<AliveResponse>("check_alive", { host, port });
    }
    if (import.meta.env.DEV) {
      return { pid: 39420, login: true, reachable: true };
    }
    return { pid: 0, login: false, reachable: false };
  },

  async fetchConfig(host: string, port: string, lang?: string): Promise<ConfigPayload> {
    if (isTauri()) {
      return invoke<ConfigPayload>("fetch_config", { host, port, lang: lang ?? null });
    }
    await getDevMock();
    return {
      mode: "online",
      language: lang || "zhCN",
      items: (mockConfigStore ?? []).map((x) => ({ ...x })),
    };
  },

  async saveConfigs(host: string, port: string, items: SaveConfigItem[]): Promise<SaveResult> {
    if (isTauri()) {
      return invoke<SaveResult>("save_configs", { host, port, items });
    }
    await getDevMock();
    for (const upd of items) {
      const target = mockConfigStore?.find(
        (c) => c.apiKey === upd.apiKey || c.name === upd.cfgKey
      );
      if (target) target.value = upd.value;
    }
    return { succeeded: items.length, failed: [] };
  },

  async readLocalConfig(gamePath: string): Promise<ConfigPayload> {
    if (isTauri()) {
      return invoke<ConfigPayload>("read_local_config", { gamePath });
    }
    await getDevMock();
    return {
      mode: "offline",
      language: "zhCN",
      items: (mockConfigStore ?? []).map((x) => ({ ...x })),
    };
  },

  async saveLocalConfig(gamePath: string, items: SaveConfigItem[]): Promise<SaveResult> {
    if (isTauri()) {
      return invoke<SaveResult>("save_local_config", { gamePath, items });
    }
    return this.saveConfigs("", "", items);
  },

  async fetchSkins(host: string, port: string, triggerDump: boolean): Promise<SkinsDatabase> {
    if (isTauri()) {
      return invoke<SkinsDatabase>("fetch_skins", { host, port, triggerDump });
    }
    return (await getDevMock()).MOCK_SKINS;
  },

  async readLocalSkins(gamePath: string): Promise<SkinsDatabase> {
    if (isTauri()) {
      return invoke<SkinsDatabase>("read_local_skins", { gamePath });
    }
    return (await getDevMock()).MOCK_SKINS;
  },

  async fetchHsSkinsCfg(host: string, port: string, online: boolean, gamePath: string): Promise<string> {
    if (isTauri()) {
      return online
        ? invoke<string>("fetch_hsskins_cfg", { host, port })
        : invoke<string>("read_local_hsskins_cfg", { gamePath });
    }
    await getDevMock();
    return mockHsSkinsCfg ?? "";
  },

  async saveHsSkinsCfg(
    host: string,
    port: string,
    online: boolean,
    gamePath: string,
    content: string
  ): Promise<string> {
    if (isTauri()) {
      if (online) {
        return invoke<string>("save_hsskins_cfg", { host, port, content });
      }
      await invoke<void>("save_local_hsskins_cfg", { gamePath, content });
      return "ok";
    }
    await getDevMock();
    mockHsSkinsCfg = content;
    return "ok";
  },

  async runWebShell(host: string, port: string, command: string): Promise<string> {
    if (isTauri()) {
      return invoke<string>("run_webshell", { host, port, command });
    }
    return `[预览模式] $ ${command}\nHearthstone.exe (PID: 39420) - HsMod 13.1.0.0 running.\n`;
  },

  async fetchBepInExLog(host: string, port: string): Promise<string> {
    if (isTauri()) {
      return invoke<string>("fetch_bepinex_log", { host, port });
    }
    return (await getDevMock()).MOCK_LOG;
  },

  async fetchBgStats(
    host: string,
    port: string,
    gamePath: string,
    online: boolean
  ): Promise<BgStatRecord[]> {
    if (isTauri()) {
      return invoke<BgStatRecord[]>("fetch_bg_stats", { host, port, gamePath, online });
    }
    return (await getDevMock()).MOCK_BG_STATS;
  },

  async detectGameInfo(overridePath?: string): Promise<GameInfo> {
    if (isTauri()) {
      return invoke<GameInfo>("detect_game_info", { overridePath: overridePath ?? null });
    }
    const base = (await getDevMock()).MOCK_GAME_INFO;
    return overridePath ? { ...base, gamePath: overridePath } : base;
  },

  async pickGameExe(): Promise<GameInfo | null> {
    if (isTauri()) {
      return invoke<GameInfo | null>("pick_game_exe");
    }
    return (await getDevMock()).MOCK_GAME_INFO;
  },

  async checkLatestRelease(): Promise<ReleaseInfo> {
    if (isTauri()) {
      return invoke<ReleaseInfo>("check_latest_release");
    }
    return (await getDevMock()).MOCK_RELEASE;
  },

  async installHsMod(options: InstallOptions): Promise<string> {
    if (isTauri()) {
      return invoke<string>("install_hsmod", { options });
    }
    const steps: InstallProgress[] = [
      { step: "备份现有配置与战绩", percent: 12, detail: "保留 HsMod.cfg 与酒馆战绩" },
      { step: "下载 BepInEx v5.4.23.6", percent: 34, detail: "BepInEx_win_x64_5.4.23.6.zip (642 KB)" },
      { step: "同步 UnstrippedCorlib", percent: 68, detail: "18/18 运行库已同步至 Unity 6000.3.11f1" },
      { step: "配置 doorstop_config.ini", percent: 80, detail: "写入 dll_search_path_override" },
      { step: "下载 HsMod 13.1.0.0", percent: 94, detail: "来源: Cliencer/HsMod" },
      { step: "安装完成", percent: 100, detail: "BepInEx v5.4.23.6 + HsMod 13.1.0.0 安装完成" },
    ];
    for (const s of steps) {
      mockInstallListeners.forEach((fn) => fn(s));
      await new Promise((r) => setTimeout(r, 260));
    }
    return "13.1.0.0";
  },

  async uninstallBepInEx(gamePath: string, keepConfig: boolean): Promise<void> {
    if (isTauri()) {
      return invoke<void>("uninstall_bepinex", { gamePath, keepConfig });
    }
  },

  async listenInstallProgress(cb: (p: InstallProgress) => void): Promise<UnlistenFn> {
    if (isTauri()) {
      return listen<InstallProgress>("install-progress", (e) => cb(e.payload));
    }
    mockInstallListeners.push(cb);
    return () => {
      mockInstallListeners = mockInstallListeners.filter((f) => f !== cb);
    };
  },

  async listModTextures(gamePath: string): Promise<ModTextureItem[]> {
    if (isTauri()) {
      return invoke<ModTextureItem[]>("list_mod_textures", { gamePath });
    }
    await getDevMock();
    return mockTextures ?? [];
  },

  async pickAndImportModTextures(gamePath: string): Promise<number> {
    if (isTauri()) {
      return invoke<number>("pick_and_import_mod_textures", { gamePath });
    }
    return 0;
  },

  async deleteModTexture(gamePath: string, fileName: string): Promise<void> {
    if (isTauri()) {
      return invoke<void>("delete_mod_texture", { gamePath, fileName });
    }
    await getDevMock();
    mockTextures = (mockTextures ?? []).filter((t) => t.fileName !== fileName);
  },

  async openTarget(target: string): Promise<void> {
    if (isTauri()) {
      return invoke<void>("open_target", { target });
    }
    if (target.startsWith("http")) {
      window.open(target, "_blank", "noopener,noreferrer");
    }
  },

  async checkAppUpdate(): Promise<AppUpdateInfo> {
    if (isTauri()) {
      return invoke<AppUpdateInfo>("check_app_update");
    }
    return (await getDevMock()).MOCK_APP_UPDATE;
  },

  async installAppUpdate(downloadUrl: string, mirrorPrefix: string): Promise<void> {
    if (isTauri()) {
      return invoke<void>("install_app_update", { downloadUrl, mirrorPrefix });
    }
    const steps: InstallProgress[] = [
      { step: "连接下载服务器", percent: 10, detail: "正在请求最新版本程序..." },
      { step: "正在下载最新版本", percent: 48, detail: "已下载 1.68 MB / 3.38 MB" },
      { step: "正在下载最新版本", percent: 86, detail: "已下载 3.38 MB / 3.38 MB" },
      { step: "校验更新包完整性", percent: 92, detail: "检查可执行文件签名与大小..." },
      { step: "正在替换并重启程序", percent: 98, detail: "即将自动启动新版本..." },
      { step: "更新完成，正在重启", percent: 100, detail: "预览模式下已模拟完成替换" },
    ];
    for (const s of steps) {
      mockAppUpdateListeners.forEach((fn) => fn(s));
      await new Promise((r) => setTimeout(r, 240));
    }
  },

  async listenAppUpdateProgress(cb: (p: InstallProgress) => void): Promise<UnlistenFn> {
    if (isTauri()) {
      return listen<InstallProgress>("app-update-progress", (e) => cb(e.payload));
    }
    mockAppUpdateListeners.push(cb);
    return () => {
      mockAppUpdateListeners = mockAppUpdateListeners.filter((f) => f !== cb);
    };
  },
};
