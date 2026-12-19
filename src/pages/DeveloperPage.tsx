import { useState } from "preact/hooks";
import type { ConfigItem, GameInfo } from "../api/bridge";
import { KNOWN_KEYS, PAGE_GROUPS } from "../data/catalog";
import { ConfigRow } from "../components/ConfigControl";
import {
  IconExternal,
  IconFolder,
  IconRefresh,
  IconTerminal,
} from "../components/Icons";

interface DeveloperPageProps {
  host: string;
  port: string;
  online: boolean;
  gameInfo: GameInfo;
  configItems: ConfigItem[];
  configMap: Map<string, ConfigItem>;
  dirtyKeys: Set<string>;
  logText: string;
  loadingLog: boolean;
  onChangeConfig: (key: string, val: string) => void;
  onEditShortcut: (item: ConfigItem) => void;
  onRefreshLog: () => void;
  onRunWebShell: (cmd: string) => Promise<string>;
  onOpenTarget: (target: string) => void;
}

export function DeveloperPage({
  host,
  port,
  online,
  gameInfo,
  configItems,
  configMap,
  dirtyKeys,
  logText,
  loadingLog,
  onChangeConfig,
  onEditShortcut,
  onRefreshLog,
  onRunWebShell,
  onOpenTarget,
}: DeveloperPageProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [shellCmd, setShellCmd] = useState("");
  const [shellOutput, setShellOutput] = useState("");
  const [runningShell, setRunningShell] = useState(false);

  const webBase = `http://${host.trim() || "localhost"}:${port.trim() || "58744"}`;
  const webShellEnabled =
    configMap.get("isWebshellEnable")?.value.toLowerCase() === "true";

  // Automatically surface any newly added HsMod config keys not yet in catalog, plus advanced entries
  const extraItems = configItems.filter(
    (item) => (!KNOWN_KEYS.has(item.key) && !item.isAdvanced) || (showAdvanced && item.isAdvanced)
  );

  const execShell = async () => {
    if (!shellCmd.trim()) return;
    setRunningShell(true);
    try {
      const out = await onRunWebShell(shellCmd.trim());
      setShellOutput(out || "(无输出或命令执行超时)");
    } finally {
      setRunningShell(false);
    }
  };

  return (
    <div class="page-container">
      {/* Quick Built-in Web Pages & Local Folders */}
      <div class="section-card">
        <div class="section-header">
          <div class="section-header-text">
            <h3 class="section-title">HsMod 内置网页与快捷目录</h3>
            <p class="section-subtitle">
              快速访问插件 Showinfo 页面或本地配置文件目录
            </p>
          </div>
        </div>
        <div class="section-body" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {[
            { label: "账号与任务信息", path: "/info" },
            { label: "卡包统计", path: "/pack" },
            { label: "卡牌收藏分析", path: "/collection" },
            { label: "对局历史", path: "/matchlog" },
            { label: "佣兵进度", path: "/mercenaries" },
            { label: "内置网页配置", path: "/config" },
          ].map((link) => (
            <button
              key={link.path}
              type="button"
              class="btn btn-sm"
              disabled={!online}
              onClick={() => onOpenTarget(`${webBase}${link.path}`)}
            >
              <IconExternal size={13} /> {link.label}
            </button>
          ))}
          {gameInfo.gameDir && (
            <button
              type="button"
              class="btn btn-sm"
              onClick={() => onOpenTarget(`${gameInfo.gameDir}/BepInEx/config`)}
            >
              <IconFolder size={13} /> 打开 BepInEx/config
            </button>
          )}
        </div>
      </div>

      {/* Developer Config Groups */}
      {PAGE_GROUPS.developer.map((group) => {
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
      })}

      {/* Dynamic Extra / Future / Advanced Configs */}
      <div class="section-card">
        <div class="section-header">
          <div class="section-header-text">
            <div class="section-title-row">
              <h3 class="section-title">扩展与底层配置</h3>
              <span class="tag tag-neutral">{extraItems.length} 项</span>
            </div>
            <p class="section-subtitle">
              自动发现未来新版 HsMod 新增配置项；开启右侧开关可显示插件底层内部参数
            </p>
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, cursor: "pointer" }}>
            <span style={{ color: "var(--text-secondary)" }}>显示底层高级项</span>
            <button
              type="button"
              role="switch"
              aria-checked={showAdvanced}
              class={`switch ${showAdvanced ? "checked" : ""}`}
              onClick={() => setShowAdvanced((v) => !v)}
            >
              <span class="switch-thumb" />
            </button>
          </label>
        </div>
        <div class="section-body" style={{ paddingTop: 6, paddingBottom: 8 }}>
          {extraItems.length === 0 ? (
            <div class="empty-state" style={{ padding: "18px 10px" }}>
              <span>当前 HsMod 版本的所有常规配置项均已完整归类至各功能页面。</span>
            </div>
          ) : (
            <div class="settings-list">
              {extraItems.map((item) => (
                <ConfigRow
                  key={item.key}
                  item={item}
                  dirty={dirtyKeys.has(item.key)}
                  onChange={onChangeConfig}
                  onEditShortcut={onEditShortcut}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Live BepInEx Log Viewer */}
      <div class="section-card">
        <div class="section-header">
          <div class="section-header-text">
            <h3 class="section-title">BepInEx 运行日志</h3>
            <p class="section-subtitle">实时查看插件最近 666 行运行日志（/bepinex.min.log）</p>
          </div>
          <button
            type="button"
            class="btn btn-sm"
            disabled={!online || loadingLog}
            onClick={onRefreshLog}
          >
            <IconRefresh size={14} className={loadingLog ? "spin" : ""} /> 拉取日志
          </button>
        </div>
        <div class="section-body">
          <pre class="terminal-output">
            {logText || (online ? "点击「拉取日志」读取最新 BepInEx 运行日志。" : "连接 HsMod 插件后可实时查看日志。")}
          </pre>
        </div>
      </div>

      {/* Built-in WebShell */}
      <div class="section-card">
        <div class="section-header">
          <div class="section-header-text">
            <div class="section-title-row">
              <h3 class="section-title">WebShell 控制台</h3>
              <span class={`tag ${webShellEnabled ? "tag-success" : "tag-neutral"}`}>
                {webShellEnabled ? "已开启" : "未开启"}
              </span>
            </div>
            <p class="section-subtitle">
              通过 HsMod 的 /webshell 接口远程执行系统命令（需先在上方开启 Webshell 并重启/保存）
            </p>
          </div>
        </div>
        <div class="section-body" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              type="text"
              class="text-input mono-input"
              style={{ flex: 1 }}
              disabled={!online || runningShell}
              placeholder="输入命令，例如 whoami 或 tasklist | findstr Hearthstone"
              value={shellCmd}
              onInput={(e) => setShellCmd((e.target as HTMLInputElement).value)}
              onKeyDown={(e) => e.key === "Enter" && execShell()}
            />
            <button
              type="button"
              class="btn btn-primary"
              disabled={!online || runningShell || !shellCmd.trim()}
              onClick={execShell}
            >
              <IconTerminal size={14} /> {runningShell ? "执行中..." : "执行"}
            </button>
          </div>
          {shellOutput && <pre class="terminal-output">{shellOutput}</pre>}
        </div>
      </div>
    </div>
  );
}
