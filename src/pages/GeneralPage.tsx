import type { AliveResponse, ConfigItem, GameInfo, ReleaseInfo } from "../api/bridge";
import { PAGE_GROUPS } from "../data/catalog";
import { ConfigRow } from "../components/ConfigControl";
import {
  IconAlert,
  IconDownload,
  IconFolder,
  IconPlug,
  IconRefresh,
} from "../components/Icons";

interface GeneralPageProps {
  host: string;
  port: string;
  onHostChange: (v: string) => void;
  onPortChange: (v: string) => void;
  alive: AliveResponse;
  connecting: boolean;
  configMode: "online" | "offline" | "none";
  onConnect: () => void;
  onLoadOffline: () => void;
  gameInfo: GameInfo;
  latestRelease: ReleaseInfo | null;
  onPickGame: () => void;
  onOpenInstall: () => void;
  onOpenGameDir: () => void;
  configMap: Map<string, ConfigItem>;
  dirtyKeys: Set<string>;
  onChangeConfig: (key: string, val: string) => void;
  onEditShortcut: (item: ConfigItem) => void;
}

export function GeneralPage({
  host,
  port,
  onHostChange,
  onPortChange,
  alive,
  connecting,
  configMode,
  onConnect,
  onLoadOffline,
  gameInfo,
  latestRelease,
  onPickGame,
  onOpenInstall,
  onOpenGameDir,
  configMap,
  dirtyKeys,
  onChangeConfig,
  onEditShortcut,
}: GeneralPageProps) {
  const hasUpdate =
    Boolean(latestRelease?.version) &&
    Boolean(gameInfo.hsmodVersion) &&
    gameInfo.hsmodVersion !== "Unknown" &&
    latestRelease!.version.replace(/^v/i, "") !== gameInfo.hsmodVersion!.replace(/^v/i, "");

  return (
    <div class="page-container">
      {/* Connection + Game Path Hero Cards */}
      <div class="hero-grid">
        {/* HsMod Server Connection */}
        <div class="section-card">
          <div class="section-header">
            <div class="section-header-text">
              <div class="section-title-row">
                <h2 class="section-title">插件服务连接</h2>
                {alive.login ? (
                  <span class="tag tag-success">已连接 · PID {alive.pid}</span>
                ) : alive.reachable ? (
                  <span class="tag tag-warning">游戏启动中 · PID {alive.pid}</span>
                ) : configMode === "offline" ? (
                  <span class="tag tag-warning">离线编辑模式</span>
                ) : (
                  <span class="tag tag-neutral">未连接</span>
                )}
              </div>
              <p class="section-subtitle">连接 HsMod 内置 HTTP 服务实现热修改，游戏关闭时可离线读写配置</p>
            </div>
          </div>

          <div class="section-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div class="conn-row">
              <div class="field-group" style={{ flex: "1 1 140px" }}>
                <label class="field-label" for="hs-host">
                  主机地址
                </label>
                <input
                  id="hs-host"
                  type="text"
                  class="text-input mono-input"
                  value={host}
                  onInput={(e) => onHostChange((e.target as HTMLInputElement).value)}
                  placeholder="localhost"
                />
              </div>
              <div class="field-group" style={{ width: 96 }}>
                <label class="field-label" for="hs-port">
                  端口
                </label>
                <input
                  id="hs-port"
                  type="text"
                  class="text-input mono-input"
                  value={port}
                  onInput={(e) => onPortChange((e.target as HTMLInputElement).value)}
                  placeholder="58744"
                />
              </div>
              <button
                type="button"
                class={`btn ${alive.login ? "btn-success" : "btn-primary"}`}
                disabled={connecting}
                onClick={onConnect}
              >
                {connecting ? (
                  <IconRefresh size={15} className="spin" />
                ) : (
                  <IconPlug size={15} />
                )}
                {connecting ? "连接中..." : alive.login ? "重新连接" : "连接插件"}
              </button>
            </div>

            {!alive.login && gameInfo.cfgExists && configMode !== "offline" && (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                <span class="setting-desc">检测到本地 HsMod.cfg，游戏未启动也可直接编辑：</span>
                <button type="button" class="btn btn-sm" onClick={onLoadOffline}>
                  离线加载配置
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Game Path & Installer */}
        <div class="section-card">
          <div class="section-header">
            <div class="section-header-text">
              <div class="section-title-row">
                <h2 class="section-title">《炉石传说》与插件安装</h2>
                {gameInfo.hsmodVersion ? (
                  <span class={`tag ${hasUpdate ? "tag-warning" : "tag-info"}`}>
                    v{gameInfo.hsmodVersion}
                    {hasUpdate ? ` → ${latestRelease?.version}` : ""}
                  </span>
                ) : (
                  <span class="tag tag-neutral">未检测到 HsMod</span>
                )}
              </div>
              <p class="section-subtitle">
                在线获取最新 BepInEx 5 x64、UnstrippedCorlib 与 HsMod 插件
              </p>
            </div>
          </div>

          <div class="section-body" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                type="text"
                class="text-input mono-input"
                style={{ flex: 1, minWidth: 0 }}
                disabled
                value={gameInfo.gamePath || "未自动检测到路径，请手动选择 Hearthstone.exe"}
                title={gameInfo.gamePath}
              />
              <button type="button" class="btn" onClick={onPickGame}>
                <IconFolder size={15} /> 选择路径
              </button>
            </div>

            {gameInfo.hasNonAsciiPath && (
              <div class="inline-notice warning" style={{ padding: "8px 10px" }}>
                <IconAlert size={15} />
                <span>路径含中文或非 ASCII 字符，可能导致 BepInEx 加载失败。</span>
              </div>
            )}

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <button
                type="button"
                class="btn btn-primary"
                disabled={!gameInfo.gamePath}
                onClick={onOpenInstall}
              >
                <IconDownload size={15} />
                {hasUpdate
                  ? `更新至 ${latestRelease?.version}`
                  : gameInfo.hsmodVersion
                    ? "更新 / 重装插件"
                    : "一键安装 HsMod"}
              </button>
              {gameInfo.gameDir && (
                <button type="button" class="btn btn-sm" onClick={onOpenGameDir}>
                  打开游戏目录
                </button>
              )}
              {latestRelease && !hasUpdate && gameInfo.hsmodVersion && (
                <span class="setting-desc" style={{ marginLeft: "auto" }}>
                  已是最新版本
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Settings Groups or Onboarding */}
      {configMap.size === 0 ? (
        <div class="section-card">
          <div class="empty-state">
            <strong style={{ color: "var(--text-primary)", fontSize: 15 }}>
              尚未加载 HsMod 配置
            </strong>
            <span>
              1. 首次使用请在上方选择 <code>Hearthstone.exe</code> 并点击「一键安装 HsMod」。
            </span>
            <span>
              2. 启动《炉石传说》进入主界面后，点击「连接插件」即可在线实时管理全部 130+ 项设置。
            </span>
            {gameInfo.cfgExists && (
              <button
                type="button"
                class="btn btn-primary"
                style={{ marginTop: 8 }}
                onClick={onLoadOffline}
              >
                先以离线模式编辑本地 HsMod.cfg
              </button>
            )}
          </div>
        </div>
      ) : (
        PAGE_GROUPS.general.map((group) => {
          const items = group.keys
            .map((k) => configMap.get(k))
            .filter((x): x is ConfigItem => Boolean(x));
          if (items.length === 0) return null;
          return (
            <div class="section-card" key={group.id}>
              <div class="section-header">
                <div class="section-header-text">
                  <div class="section-title-row">
                    <h3 class="section-title">{group.title}</h3>
                    {group.badge && <span class="section-badge">{group.badge}</span>}
                  </div>
                  {group.subtitle && <p class="section-subtitle">{group.subtitle}</p>}
                </div>
              </div>
              <div class="section-body" style={{ paddingTop: 6, paddingBottom: 8 }}>
                <div class="settings-list">
                  {items.map((item) => (
                    <ConfigRow
                      key={item.key}
                      item={item}
                      dirty={dirtyKeys.has(item.key)}
                      onChange={onChangeConfig}
                      onEditShortcut={onEditShortcut}
                    />
                  ))}
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
