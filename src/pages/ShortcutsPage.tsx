import type { ConfigItem } from "../api/bridge";
import { PAGE_GROUPS } from "../data/catalog";
import { ConfigRow } from "../components/ConfigControl";
import { IconAlert } from "../components/Icons";

interface ShortcutsPageProps {
  configMap: Map<string, ConfigItem>;
  dirtyKeys: Set<string>;
  onChangeConfig: (key: string, val: string) => void;
  onEditShortcut: (item: ConfigItem) => void;
}

export function ShortcutsPage({
  configMap,
  dirtyKeys,
  onChangeConfig,
  onEditShortcut,
}: ShortcutsPageProps) {
  if (configMap.size === 0) {
    return (
      <div class="page-container">
        <div class="section-card">
          <div class="empty-state">
            <span>请先连接 HsMod 插件或加载本地配置后再自定义快捷键。</span>
          </div>
        </div>
      </div>
    );
  }

  const shortcutsEnabled = configMap.get("isShortcutsEnable");
  const isEnabled = shortcutsEnabled?.value.toLowerCase() === "true";

  return (
    <div class="page-container">
      {shortcutsEnabled && !isEnabled && (
        <div
          class="inline-notice warning"
          style={{ justifyContent: "space-between", alignItems: "center" }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <IconAlert size={16} />
            <span>当前「快捷键状态」处于关闭状态，自定义热键将在启用后生效。</span>
          </div>
          <button
            type="button"
            class="btn btn-sm btn-primary"
            onClick={() => onChangeConfig("isShortcutsEnable", "true")}
          >
            立即开启快捷键
          </button>
        </div>
      )}

      <div class="inline-notice info">
        <span>
          <strong>提示：</strong>
          <code>F4</code> 为 HsMod 内置固定热键（导出皮肤库、重载 HsSkins.cfg 与卡牌插画 MOD、重启 Web 服务），其余快捷键均可点击右侧键帽实时捕获修改。
        </span>
      </div>

      {PAGE_GROUPS.shortcuts.map((group) => {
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
    </div>
  );
}
