import type { ConfigItem } from "../api/bridge";
import { PAGE_GROUPS } from "../data/catalog";
import { ConfigRow } from "../components/ConfigControl";
import { IconChart } from "../components/Icons";

interface BattlePageProps {
  configMap: Map<string, ConfigItem>;
  dirtyKeys: Set<string>;
  onChangeConfig: (key: string, val: string) => void;
  onJumpBgStats: () => void;
}

export function BattlePage({
  configMap,
  dirtyKeys,
  onChangeConfig,
  onJumpBgStats,
}: BattlePageProps) {
  if (configMap.size === 0) {
    return (
      <div class="page-container">
        <div class="section-card">
          <div class="empty-state">
            <span>请先连接 HsMod 插件或加载本地配置后再调整对战增强选项。</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div class="page-container">
      {PAGE_GROUPS.battle.map((group) => {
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
              {group.id === "battlegrounds" && (
                <button type="button" class="btn btn-sm" onClick={onJumpBgStats}>
                  <IconChart size={14} /> 查看酒馆战绩
                </button>
              )}
            </div>
            <div class="section-body" style={{ paddingTop: 6, paddingBottom: 8 }}>
              <div class="settings-list">
                {items.map((item) => (
                  <ConfigRow
                    key={item.key}
                    item={item}
                    dirty={dirtyKeys.has(item.key)}
                    onChange={onChangeConfig}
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
