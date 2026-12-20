import { useCallback, useEffect, useMemo, useRef, useState } from "preact/hooks";
import {
  api,
  isTauri,
  type AliveResponse,
  type AppUpdateInfo,
  type BgStatRecord,
  type ConfigItem,
  type GameInfo,
  type InstallProgress,
  type ModTextureItem,
  type ReleaseInfo,
  type SkinsDatabase,
} from "./api/bridge";
import { NAV_ITEMS, type PageId } from "./data/catalog";
import { ConfigRow } from "./components/ConfigControl";
import {
  IconChart,
  IconDownload,
  IconExternal,
  IconGitHub,
  IconKeyboard,
  IconLayers,
  IconMenu,
  IconMoon,
  IconRefresh,
  IconSave,
  IconSearch,
  IconSettings,
  IconSmartphone,
  IconSparkles,
  IconSun,
  IconSwords,
  IconTerminal,
  IconX,
} from "./components/Icons";
import { AppUpdateModal } from "./components/AppUpdateModal";
import { InstallModal } from "./components/InstallModal";
import { KeyCaptureModal } from "./components/KeyCaptureModal";
import { ToastStack, type ToastItem } from "./components/Toast";
import { BattlePage } from "./pages/BattlePage";
import { BgStatsPage } from "./pages/BgStatsPage";
import { DeveloperPage } from "./pages/DeveloperPage";
import { GeneralPage } from "./pages/GeneralPage";
import { ShortcutsPage } from "./pages/ShortcutsPage";
import { SimulationPage } from "./pages/SimulationPage";
import { SkinsPage } from "./pages/SkinsPage";

const APP_VERSION = "2.0.1";
const PROMO_TEXT = "手机版炉石插件下载，无需root即可使用！";
const PROMO_URL = "https://b23.tv/Wc79XGq";

const EMPTY_GAME: GameInfo = {
  gamePath: "",
  gameDir: "",
  hasNonAsciiPath: false,
  bepinexInstalled: false,
  hsmodVersion: null,
  cfgExists: false,
  modDataDir: "",
};

const EMPTY_SKINS: SkinsDatabase = { loaded: false, categories: {} };

const NAV_ICONS: Record<PageId, () => preact.JSX.Element> = {
  general: () => <IconSettings size={18} />,
  battle: () => <IconSwords size={18} />,
  skins: () => <IconSparkles size={18} />,
  shortcuts: () => <IconKeyboard size={18} />,
  simulation: () => <IconLayers size={18} />,
  bgstats: () => <IconChart size={18} />,
  developer: () => <IconTerminal size={18} />,
};

export function App() {
  const [page, setPage] = useState<PageId>("general");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    const saved = localStorage.getItem("hsmod_theme");
    if (saved === "dark" || saved === "light") return saved;
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });

  // Connection & Game state
  const [host, setHost] = useState(() => localStorage.getItem("hsmod_host") || "localhost");
  const [port, setPort] = useState(() => localStorage.getItem("hsmod_port") || "58744");
  const [alive, setAlive] = useState<AliveResponse>({ pid: 0, login: false, reachable: false });
  const [connecting, setConnecting] = useState(false);
  const [configMode, setConfigMode] = useState<"online" | "offline" | "none">("none");
  const [gameInfo, setGameInfo] = useState<GameInfo>(EMPTY_GAME);
  const [latestRelease, setLatestRelease] = useState<ReleaseInfo | null>(null);

  // Config & Dirty tracking
  const [originalItems, setOriginalItems] = useState<ConfigItem[]>([]);
  const [draftValues, setDraftValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // Skins, HsSkins.cfg, ModData, BG Stats, Logs
  const [skinsDb, setSkinsDb] = useState<SkinsDatabase>(EMPTY_SKINS);
  const [loadingSkins, setLoadingSkins] = useState(false);
  const [hsSkinsCfg, setHsSkinsCfg] = useState("");
  const [modTextures, setModTextures] = useState<ModTextureItem[]>([]);
  const [bgStats, setBgStats] = useState<BgStatRecord[]>([]);
  const [loadingBgStats, setLoadingBgStats] = useState(false);
  const [logText, setLogText] = useState("");
  const [loadingLog, setLoadingLog] = useState(false);

  // Modals, Installer, Search, Toasts
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const contentScrollRef = useRef<HTMLElement>(null);
  const [editingShortcut, setEditingShortcut] = useState<ConfigItem | null>(null);
  const [installOpen, setInstallOpen] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [installProgress, setInstallProgress] = useState<InstallProgress | null>(null);
  const [mirrorPrefix, setMirrorPrefix] = useState(
    () => localStorage.getItem("hsmod_mirror") || ""
  );
  const [appUpdate, setAppUpdate] = useState<AppUpdateInfo | null>(null);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [updatingApp, setUpdatingApp] = useState(false);
  const [appUpdateProgress, setAppUpdateProgress] = useState<InstallProgress | null>(null);
  const [checkingAppUpdate, setCheckingAppUpdate] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastSeq = useRef(0);

  // Reset scroll position smoothly when switching pages or toggling search mode
  useEffect(() => {
    contentScrollRef.current?.scrollTo({ top: 0 });
  }, [page, searchQuery.trim().length > 0]);

  const pushToast = useCallback((kind: ToastItem["kind"], message: string) => {
    const id = ++toastSeq.current;
    setToasts((prev) => [...prev.slice(-3), { id, kind, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  // Theme sync
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("hsmod_theme", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("hsmod_host", host);
  }, [host]);

  useEffect(() => {
    localStorage.setItem("hsmod_port", port);
  }, [port]);

  useEffect(() => {
    localStorage.setItem("hsmod_mirror", mirrorPrefix);
  }, [mirrorPrefix]);

  // Listen to installer & app self-updater progress events from Rust
  useEffect(() => {
    let unlistenInstall: (() => void) | null = null;
    let unlistenAppUpdate: (() => void) | null = null;
    api.listenInstallProgress((p) => setInstallProgress(p)).then((fn) => {
      unlistenInstall = fn;
    });
    api.listenAppUpdateProgress((p) => setAppUpdateProgress(p)).then((fn) => {
      unlistenAppUpdate = fn;
    });
    return () => {
      unlistenInstall?.();
      unlistenAppUpdate?.();
    };
  }, []);

  // Merged live ConfigItem view (original + local edits)
  const mergedItems = useMemo(() => {
    return originalItems.map((item) =>
      item.key in draftValues ? { ...item, value: draftValues[item.key] } : item
    );
  }, [originalItems, draftValues]);

  const configMap = useMemo(() => {
    const m = new Map<string, ConfigItem>();
    for (const item of mergedItems) {
      m.set(item.key, item);
    }
    return m;
  }, [mergedItems]);

  const dirtyKeys = useMemo(() => {
    const s = new Set<string>();
    for (const item of originalItems) {
      if (item.key in draftValues && draftValues[item.key] !== item.value) {
        s.add(item.key);
      }
    }
    return s;
  }, [originalItems, draftValues]);

  const handleChangeConfig = useCallback((key: string, nextVal: string) => {
    setDraftValues((prev) => ({ ...prev, [key]: nextVal }));
  }, []);

  const refreshModTextures = useCallback(async (gPath: string) => {
    if (!gPath) {
      setModTextures([]);
      return;
    }
    try {
      const list = await api.listModTextures(gPath);
      setModTextures(list);
    } catch {
      setModTextures([]);
    }
  }, []);

  const refreshBgStats = useCallback(
    async (h: string, p: string, gPath: string, isOnline: boolean) => {
      setLoadingBgStats(true);
      try {
        const recs = await api.fetchBgStats(h, p, gPath, isOnline);
        setBgStats(recs);
      } catch {
        setBgStats([]);
      } finally {
        setLoadingBgStats(false);
      }
    },
    []
  );

  const loadOffline = useCallback(
    async (gPath: string, silent = false) => {
      if (!gPath) return false;
      try {
        const payload = await api.readLocalConfig(gPath);
        setOriginalItems(payload.items);
        setDraftValues({});
        setConfigMode("offline");
        const [skins, hsSkins] = await Promise.all([
          api.readLocalSkins(gPath).catch(() => EMPTY_SKINS),
          api.fetchHsSkinsCfg(host, port, false, gPath).catch(() => ""),
        ]);
        setSkinsDb(skins);
        setHsSkinsCfg(hsSkins);
        await refreshBgStats(host, port, gPath, false);
        if (!silent) pushToast("info", "已以离线模式加载本地 HsMod.cfg");
        return true;
      } catch (e) {
        if (!silent) pushToast("error", String(e));
        return false;
      }
    },
    [host, port, pushToast, refreshBgStats]
  );

  const connectAndSync = useCallback(
    async (
      targetHost = host,
      targetPort = port,
      currentGamePath = gameInfo.gamePath,
      silent = false
    ) => {
      setConnecting(true);
      try {
        const status = await api.checkAlive(targetHost, targetPort);
        setAlive(status);
        if (status.login || status.reachable) {
          const payload = await api.fetchConfig(targetHost, targetPort, "zhCN");
          setOriginalItems(payload.items);
          setDraftValues({});
          setConfigMode("online");

          const [skins, hsSkins] = await Promise.all([
            api.fetchSkins(targetHost, targetPort, false).catch(() => EMPTY_SKINS),
            api.fetchHsSkinsCfg(targetHost, targetPort, true, currentGamePath).catch(() => ""),
          ]);
          setSkinsDb(skins);
          setHsSkinsCfg(hsSkins);
          await refreshBgStats(targetHost, targetPort, currentGamePath, true);
          if (!silent) {
            pushToast(
              "success",
              `已连接 HsMod（PID: ${status.pid}），加载 ${payload.items.length} 项配置`
            );
          }
        } else {
          if (!silent) {
            pushToast("info", "未检测到运行中的 HsMod 服务，请先启动《炉石传说》");
          }
          if (currentGamePath) {
            await loadOffline(currentGamePath, true);
          }
        }
      } catch (e) {
        setAlive({ pid: 0, login: false, reachable: false });
        if (!silent) pushToast("error", `连接失败：${String(e)}`);
      } finally {
        setConnecting(false);
      }
    },
    [host, port, gameInfo.gamePath, loadOffline, pushToast, refreshBgStats]
  );

  const handleCheckAppUpdate = useCallback(
    async (manual = false) => {
      if (checkingAppUpdate) return;
      setCheckingAppUpdate(true);
      try {
        const info = await api.checkAppUpdate();
        setAppUpdate(info);
        if (info.hasUpdate) {
          const skipped = localStorage.getItem("hsmod_skipped_app_version");
          if (manual || skipped !== info.latestVersion) {
            setUpdateModalOpen(true);
          }
        } else if (manual) {
          pushToast("success", `当前已是最新版本 v${info.currentVersion}`);
        }
      } catch (e) {
        if (manual) {
          pushToast("error", String(e));
        }
      } finally {
        setCheckingAppUpdate(false);
      }
    },
    [checkingAppUpdate, pushToast]
  );

  const handleInstallAppUpdate = useCallback(async () => {
    if (!appUpdate || !appUpdate.downloadUrl || updatingApp) return;
    setUpdatingApp(true);
    setAppUpdateProgress({ step: "准备更新", percent: 3, detail: "初始化下载..." });
    try {
      await api.installAppUpdate(appUpdate.downloadUrl, mirrorPrefix);
      if (!isTauri()) {
        pushToast("success", `预览模式：模拟自动更新至 v${appUpdate.latestVersion} 完成`);
        setUpdateModalOpen(false);
      }
    } catch (e) {
      pushToast("error", String(e));
    } finally {
      setUpdatingApp(false);
    }
  }, [appUpdate, mirrorPrefix, pushToast, updatingApp]);

  const handleSkipAppUpdate = useCallback(
    (version: string) => {
      localStorage.setItem("hsmod_skipped_app_version", version);
      setUpdateModalOpen(false);
      pushToast("info", `已暂时忽略 v${version} 弹窗提醒，仍可随时点击顶部按钮更新`);
    },
    [pushToast]
  );

  // Initial startup bootstrap
  useEffect(() => {
    (async () => {
      const savedPath = localStorage.getItem("hsmod_game_path") || undefined;
      const gInfo = await api.detectGameInfo(savedPath);
      setGameInfo(gInfo);
      if (gInfo.gamePath) {
        localStorage.setItem("hsmod_game_path", gInfo.gamePath);
        refreshModTextures(gInfo.gamePath);
      }
      api
        .checkLatestRelease()
        .then(setLatestRelease)
        .catch(() => {});
      api
        .checkAppUpdate()
        .then((info) => {
          setAppUpdate(info);
          const skipped = localStorage.getItem("hsmod_skipped_app_version");
          if (info.hasUpdate && skipped !== info.latestVersion) {
            setUpdateModalOpen(true);
          }
        })
        .catch(() => {});
      await connectAndSync(host, port, gInfo.gamePath, true);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Periodic heartbeat check every 3.5s
  useEffect(() => {
    const timer = window.setInterval(async () => {
      if (!isTauri()) return;
      const status = await api.checkAlive(host, port);
      setAlive((prev) =>
        prev.pid === status.pid &&
        prev.login === status.login &&
        prev.reachable === status.reachable
          ? prev
          : status
      );
    }, 3500);
    return () => window.clearInterval(timer);
  }, [host, port]);

  const handleSave = useCallback(async () => {
    if (dirtyKeys.size === 0 || saving) return;
    setSaving(true);
    try {
      const updates = originalItems
        .filter((item) => dirtyKeys.has(item.key))
        .map((item) => ({
          apiKey: item.apiKey,
          cfgKey: item.name,
          section: item.label,
          value: draftValues[item.key],
        }));

      const res =
        configMode === "online" && (alive.login || alive.reachable)
          ? await api.saveConfigs(host, port, updates)
          : await api.saveLocalConfig(gameInfo.gamePath, updates);

      // Update original baseline for saved items
      const failedKeys = new Set(res.failed.map((f) => f.key));
      setOriginalItems((prev) =>
        prev.map((item) =>
          dirtyKeys.has(item.key) && !failedKeys.has(item.name)
            ? { ...item, value: draftValues[item.key] }
            : item
        )
      );
      setDraftValues((prev) => {
        const next: Record<string, string> = {};
        for (const [k, v] of Object.entries(prev)) {
          const orig = originalItems.find((o) => o.key === k);
          if (orig && failedKeys.has(orig.name)) next[k] = v;
        }
        return next;
      });

      if (res.failed.length === 0) {
        pushToast(
          "success",
          configMode === "online"
            ? `已保存并实时应用 ${res.succeeded} 项设置`
            : `已写入本地 HsMod.cfg（${res.succeeded} 项，启动游戏后生效）`
        );
      } else {
        pushToast(
          "error",
          `成功 ${res.succeeded} 项，失败 ${res.failed.length} 项：${res.failed[0].message}`
        );
      }
    } catch (e) {
      pushToast("error", `保存失败：${String(e)}`);
    } finally {
      setSaving(false);
    }
  }, [
    dirtyKeys,
    saving,
    originalItems,
    draftValues,
    configMode,
    alive,
    host,
    port,
    gameInfo.gamePath,
    pushToast,
  ]);

  // Global keyboard shortcuts: Ctrl+K search, Ctrl+S save
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        if (dirtyKeys.size > 0) {
          e.preventDefault();
          handleSave();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dirtyKeys.size, handleSave]);

  const handlePickGame = async () => {
    const picked = await api.pickGameExe();
    if (picked) {
      setGameInfo(picked);
      localStorage.setItem("hsmod_game_path", picked.gamePath);
      refreshModTextures(picked.gamePath);
      pushToast("success", "已更新炉石传说安装路径");
      if (!alive.login && picked.cfgExists) {
        loadOffline(picked.gamePath, true);
      }
    }
  };

  const handleInstall = async (mode: "full" | "update_only", preserveConfig: boolean) => {
    setInstalling(true);
    setInstallProgress({ step: "准备安装", percent: 3, detail: "初始化任务..." });
    try {
      const version = await api.installHsMod({
        gamePath: gameInfo.gamePath,
        mode,
        preserveConfig,
        mirrorPrefix,
      });
      const updated = await api.detectGameInfo(gameInfo.gamePath);
      setGameInfo(updated);
      pushToast("success", `HsMod ${version} 安装完成，启动游戏后即可连接！`);
    } catch (e) {
      pushToast("error", String(e));
    } finally {
      setInstalling(false);
    }
  };

  const handleUninstall = async (keepConfig: boolean) => {
    try {
      await api.uninstallBepInEx(gameInfo.gamePath, keepConfig);
      const updated = await api.detectGameInfo(gameInfo.gamePath);
      setGameInfo(updated);
      pushToast(
        "success",
        keepConfig
          ? "已卸载 BepInEx 与 HsMod，配置已备份至游戏目录 HsMod_Config_Backup"
          : "已卸载 BepInEx 与 HsMod"
      );
      setInstallOpen(false);
    } catch (e) {
      pushToast("error", String(e));
    }
  };

  const handleDumpAndReloadSkins = async () => {
    setLoadingSkins(true);
    try {
      const db =
        configMode === "online" && (alive.login || alive.reachable)
          ? await api.fetchSkins(host, port, true)
          : await api.readLocalSkins(gameInfo.gamePath);
      setSkinsDb(db);
      if (db.loaded) {
        pushToast("success", "皮肤数据库已刷新");
      } else {
        pushToast("info", "皮肤库为空，请先进入游戏主界面后再点击拉取（或游戏内按 F4）");
      }
    } catch (e) {
      pushToast("error", String(e));
    } finally {
      setLoadingSkins(false);
    }
  };

  const handleSaveHsSkinsCfg = async (content: string) => {
    try {
      const isOnline = configMode === "online" && (alive.login || alive.reachable);
      await api.saveHsSkinsCfg(host, port, isOnline, gameInfo.gamePath, content);
      setHsSkinsCfg(content);
      pushToast(
        "success",
        isOnline
          ? "HsSkins.cfg 已更新并重载（对局中模拟拔线生效）"
          : "已写入本地 HsSkins.cfg"
      );
    } catch (e) {
      pushToast("error", String(e));
    }
  };

  const handleImportModTextures = async () => {
    try {
      const count = await api.pickAndImportModTextures(gameInfo.gamePath);
      if (count > 0) {
        await refreshModTextures(gameInfo.gamePath);
        pushToast("success", `成功导入 ${count} 张卡牌插画 MOD，游戏内按 F4 即可重载`);
      }
    } catch (e) {
      pushToast("error", String(e));
    }
  };

  const handleDeleteModTexture = async (fileName: string) => {
    try {
      await api.deleteModTexture(gameInfo.gamePath, fileName);
      await refreshModTextures(gameInfo.gamePath);
      pushToast("info", `已删除 ${fileName}`);
    } catch (e) {
      pushToast("error", String(e));
    }
  };

  const handleRefreshLog = async () => {
    setLoadingLog(true);
    try {
      const text = await api.fetchBepInExLog(host, port);
      setLogText(text);
    } catch (e) {
      pushToast("error", String(e));
    } finally {
      setLoadingLog(false);
    }
  };

  // Global search filter across all config items
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;
    return mergedItems.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.key.toLowerCase().includes(q) ||
        item.label.toLowerCase().includes(q)
    );
  }, [mergedItems, searchQuery]);

  const activeNavIndex = NAV_ITEMS.findIndex((n) => n.id === page);
  const activeNav = NAV_ITEMS[activeNavIndex] || NAV_ITEMS[0];
  const isOnline = configMode === "online" && (alive.login || alive.reachable);

  return (
    <div class={`app-shell ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>
      {/* Sidebar */}
      <aside class="sidebar">
        <div class="brand-header">
          <img src="/appicon.png" alt="HsMod" class="brand-logo" />
          <div class="brand-text">
            <div class="brand-title">HsMod 配置器</div>
            <button
              type="button"
              class="brand-version-btn"
              disabled={checkingAppUpdate}
              onClick={() => handleCheckAppUpdate(true)}
              title="点击检查管理器更新"
            >
              {checkingAppUpdate
                ? `v${APP_VERSION} · 检查更新中...`
                : appUpdate?.hasUpdate
                  ? `v${APP_VERSION} → v${appUpdate.latestVersion}`
                  : `v${APP_VERSION} · 检查更新`}
            </button>
          </div>
        </div>

        <nav class="nav-list" aria-label="主导航">
          <div
            class="nav-indicator"
            style={{ transform: `translateY(${activeNavIndex * 44}px)` }}
          />
          {NAV_ITEMS.map((item) => {
            const active = page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                class={`nav-btn ${active ? "active" : ""}`}
                onClick={() => {
                  setPage(item.id);
                  if (searchQuery) setSearchQuery("");
                }}
                title={sidebarCollapsed ? item.label : undefined}
              >
                <span class="nav-icon">{NAV_ICONS[item.id]()}</span>
                <span class="nav-label">{item.label}</span>
                {item.id === "bgstats" && bgStats.length > 0 && (
                  <span class="nav-badge">{bgStats.length}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div class="sidebar-footer">
          <div
            class="status-pill-card"
            title={
              isOnline
                ? `已连接至 ${host}:${port} (PID ${alive.pid})`
                : configMode === "offline"
                  ? "离线编辑本地 HsMod.cfg"
                  : "未连接到游戏"
            }
          >
            <span
              class={`status-dot ${
                isOnline ? "online" : configMode === "offline" ? "offline" : "disconnected"
              }`}
            />
            <div class="sidebar-footer-text" style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600, color: "var(--text-primary)", lineHeight: 1.25 }}>
                {isOnline
                  ? "实时在线"
                  : configMode === "offline"
                    ? "离线文件"
                    : "未连接插件"}
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: "var(--text-muted)",
                  fontVariantNumeric: "tabular-nums",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {isOnline
                  ? `PID ${alive.pid}`
                  : gameInfo.hsmodVersion
                    ? `本地 v${gameInfo.hsmodVersion}`
                    : "等待安装或启动"}
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div class="main-column">
        <header class="topbar">
          <button
            type="button"
            class="icon-btn"
            onClick={() => setSidebarCollapsed((v) => !v)}
            title="折叠/展开侧边栏"
            aria-label="切换侧边栏"
          >
            <IconMenu size={18} />
          </button>

          <div class="topbar-title-group">
            <h1 class="topbar-title">
              {searchResults ? `搜索结果（${searchResults.length}）` : activeNav.label}
            </h1>
            <span class="topbar-sub">
              {searchResults
                ? `正在全部 ${mergedItems.length} 项配置中筛选 “${searchQuery}”`
                : activeNav.shortDesc}
            </span>
          </div>

          <div class="topbar-spacer" />

          <div class="search-box">
            <span class="search-box-icon">
              <IconSearch size={14} />
            </span>
            <input
              ref={searchInputRef}
              type="text"
              class="search-input"
              placeholder="搜索全部配置项..."
              value={searchQuery}
              onInput={(e) => setSearchQuery((e.target as HTMLInputElement).value)}
            />
            {searchQuery ? (
              <button
                type="button"
                class="search-clear"
                onClick={() => setSearchQuery("")}
                aria-label="清除搜索"
              >
                <IconX size={13} />
              </button>
            ) : (
              <span class="search-kbd">Ctrl K</span>
            )}
          </div>

          <div class="topbar-actions">
            {appUpdate?.hasUpdate && (
              <button
                type="button"
                class="update-pill-btn"
                onClick={() => setUpdateModalOpen(true)}
                title={`点击自动更新至 v${appUpdate.latestVersion}`}
              >
                <IconDownload size={13} /> 发现新版 v{appUpdate.latestVersion}
              </button>
            )}

            <button
              type="button"
              class="icon-btn"
              disabled={connecting}
              onClick={() => connectAndSync(host, port, gameInfo.gamePath, false)}
              title="刷新连接与配置"
              aria-label="刷新"
            >
              <IconRefresh size={17} className={connecting ? "spin" : ""} />
            </button>

            <button
              type="button"
              class={`icon-btn ${dirtyKeys.size > 0 ? "accent-active" : ""}`}
              disabled={dirtyKeys.size === 0 || saving}
              onClick={handleSave}
              title="保存修改 (Ctrl+S)"
              aria-label="保存"
            >
              <IconSave size={17} />
              {dirtyKeys.size > 0 && <span class="dirty-count-badge">{dirtyKeys.size}</span>}
            </button>

            <button
              type="button"
              class="icon-btn"
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
              title={theme === "dark" ? "切换至浅色主题" : "切换至深色主题"}
              aria-label="切换主题"
            >
              {theme === "dark" ? <IconSun size={17} /> : <IconMoon size={17} />}
            </button>

            <button
              type="button"
              class="icon-btn"
              onClick={() => api.openTarget("https://github.com/Cliencer/HsMod-Configuration")}
              title="访问 GitHub 仓库"
              aria-label="GitHub"
            >
              <IconGitHub size={17} />
            </button>
          </div>
        </header>

        <button
          type="button"
          class="promo-banner"
          onClick={() =>
            api.openTarget(PROMO_URL).catch((e) => pushToast("error", String(e)))
          }
          title={`点击在默认浏览器中打开 ${PROMO_URL}`}
        >
          <span class="promo-banner-icon">
            <IconSmartphone size={15} />
          </span>
          <span class="promo-banner-text">{PROMO_TEXT}</span>
          <span class="promo-banner-cta">
            前往查看 <IconExternal size={12} />
          </span>
        </button>

        <main class="content-scroll" ref={contentScrollRef}>
          {searchResults ? (
            <div class="page-container" key="search">
              <div class="section-card">
                <div class="section-header">
                  <div class="section-header-text">
                    <h3 class="section-title">全局配置检索</h3>
                    <p class="section-subtitle">
                      匹配配置名、说明、分区与内部键名，可直接在此修改并保存
                    </p>
                  </div>
                  <button
                    type="button"
                    class="btn btn-sm"
                    onClick={() => setSearchQuery("")}
                  >
                    返回当前页面
                  </button>
                </div>
                <div class="section-body" style={{ paddingTop: 6 }}>
                  {searchResults.length === 0 ? (
                    <div class="empty-state">
                      <span>未找到与 “{searchQuery}” 匹配的配置项。</span>
                    </div>
                  ) : (
                    <div class="settings-list">
                      {searchResults.map((item) => (
                        <ConfigRow
                          key={item.key}
                          item={item}
                          dirty={dirtyKeys.has(item.key)}
                          onChange={handleChangeConfig}
                          onEditShortcut={setEditingShortcut}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div key={page}>
              {page === "general" && (
                <GeneralPage
                  host={host}
                  port={port}
                  onHostChange={setHost}
                  onPortChange={setPort}
                  alive={alive}
                  connecting={connecting}
                  configMode={configMode}
                  onConnect={() => connectAndSync(host, port, gameInfo.gamePath, false)}
                  onLoadOffline={() => loadOffline(gameInfo.gamePath, false)}
                  gameInfo={gameInfo}
                  latestRelease={latestRelease}
                  onPickGame={handlePickGame}
                  onOpenInstall={() => setInstallOpen(true)}
                  onOpenGameDir={() => api.openTarget(gameInfo.gameDir)}
                  configMap={configMap}
                  dirtyKeys={dirtyKeys}
                  onChangeConfig={handleChangeConfig}
                  onEditShortcut={setEditingShortcut}
                />
              )}

              {page === "battle" && (
                <BattlePage
                  configMap={configMap}
                  dirtyKeys={dirtyKeys}
                  onChangeConfig={handleChangeConfig}
                  onJumpBgStats={() => setPage("bgstats")}
                />
              )}

              {page === "skins" && (
                <SkinsPage
                  configMap={configMap}
                  dirtyKeys={dirtyKeys}
                  skinsDb={skinsDb}
                  loadingSkins={loadingSkins}
                  online={isOnline}
                  gameInfo={gameInfo}
                  hsSkinsCfg={hsSkinsCfg}
                  modTextures={modTextures}
                  onChangeConfig={handleChangeConfig}
                  onDumpAndReloadSkins={handleDumpAndReloadSkins}
                  onSaveHsSkinsCfg={handleSaveHsSkinsCfg}
                  onRefreshModTextures={() => refreshModTextures(gameInfo.gamePath)}
                  onImportModTextures={handleImportModTextures}
                  onDeleteModTexture={handleDeleteModTexture}
                  onOpenModDataDir={() => api.openTarget(gameInfo.modDataDir)}
                />
              )}

              {page === "shortcuts" && (
                <ShortcutsPage
                  configMap={configMap}
                  dirtyKeys={dirtyKeys}
                  onChangeConfig={handleChangeConfig}
                  onEditShortcut={setEditingShortcut}
                />
              )}

              {page === "simulation" && (
                <SimulationPage
                  configMap={configMap}
                  dirtyKeys={dirtyKeys}
                  onChangeConfig={handleChangeConfig}
                />
              )}

              {page === "bgstats" && (
                <BgStatsPage
                  records={bgStats}
                  loading={loadingBgStats}
                  onRefresh={() => refreshBgStats(host, port, gameInfo.gamePath, isOnline)}
                />
              )}

              {page === "developer" && (
                <DeveloperPage
                  host={host}
                  port={port}
                  online={isOnline}
                  gameInfo={gameInfo}
                  configItems={mergedItems}
                  configMap={configMap}
                  dirtyKeys={dirtyKeys}
                  logText={logText}
                  loadingLog={loadingLog}
                  onChangeConfig={handleChangeConfig}
                  onEditShortcut={setEditingShortcut}
                  onRefreshLog={handleRefreshLog}
                  onRunWebShell={(cmd) => api.runWebShell(host, port, cmd)}
                  onOpenTarget={(t) =>
                    api.openTarget(t).catch((e) => pushToast("error", String(e)))
                  }
                />
              )}
            </div>
          )}
        </main>

        {/* Floating Unsaved Changes Bar */}
        <div class="save-bar-wrap">
          <div class={`save-bar ${dirtyKeys.size > 0 ? "visible" : ""}`}>
            <span class="save-bar-text">
              <span class="setting-dirty-dot" />
              有 {dirtyKeys.size} 项未保存更改
            </span>
            <button
              type="button"
              class="btn btn-sm btn-ghost"
              disabled={saving}
              onClick={() => setDraftValues({})}
            >
              放弃更改
            </button>
            <button
              type="button"
              class="btn btn-sm btn-primary"
              disabled={saving}
              onClick={handleSave}
            >
              <IconSave size={14} />
              {saving ? "保存中..." : "保存并应用"}
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Modals */}
      <KeyCaptureModal
        item={editingShortcut}
        onClose={() => setEditingShortcut(null)}
        onConfirm={handleChangeConfig}
      />

      <InstallModal
        open={installOpen}
        gameInfo={gameInfo}
        latestRelease={latestRelease}
        gameRunning={alive.reachable || alive.login}
        installing={installing}
        progress={installProgress}
        mirrorPrefix={mirrorPrefix}
        onMirrorChange={setMirrorPrefix}
        onInstall={handleInstall}
        onUninstall={handleUninstall}
        onClose={() => setInstallOpen(false)}
      />

      <AppUpdateModal
        open={updateModalOpen}
        info={appUpdate}
        updating={updatingApp}
        progress={appUpdateProgress}
        mirrorPrefix={mirrorPrefix}
        onMirrorChange={setMirrorPrefix}
        onUpdate={handleInstallAppUpdate}
        onSkipVersion={handleSkipAppUpdate}
        onOpenReleasePage={(url) => api.openTarget(url)}
        onClose={() => setUpdateModalOpen(false)}
      />

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
