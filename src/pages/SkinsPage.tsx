import type { ConfigItem, GameInfo, ModTextureItem, SkinsDatabase } from "../api/bridge";
import { PAGE_GROUPS, SKIN_FIELDS } from "../data/catalog";
import { ConfigRow } from "../components/ConfigControl";
import { HeroMappingEditor } from "../components/HeroMappingEditor";
import { ModTexturesManager } from "../components/ModTexturesManager";
import { SkinCombobox } from "../components/SkinCombobox";
import { IconRefresh } from "../components/Icons";

interface SkinsPageProps {
  configMap: Map<string, ConfigItem>;
  dirtyKeys: Set<string>;
  skinsDb: SkinsDatabase;
  loadingSkins: boolean;
  online: boolean;
  gameInfo: GameInfo;
  hsSkinsCfg: string;
  modTextures: ModTextureItem[];
  onChangeConfig: (key: string, val: string) => void;
  onDumpAndReloadSkins: () => void;
  onSaveHsSkinsCfg: (content: string) => Promise<void>;
  onRefreshModTextures: () => void;
  onImportModTextures: () => void;
  onDeleteModTexture: (fileName: string) => void;
  onOpenModDataDir: () => void;
}

export function SkinsPage({
  configMap,
  dirtyKeys,
  skinsDb,
  loadingSkins,
  online,
  gameInfo,
  hsSkinsCfg,
  modTextures,
  onChangeConfig,
  onDumpAndReloadSkins,
  onSaveHsSkinsCfg,
  onRefreshModTextures,
  onImportModTextures,
  onDeleteModTexture,
  onOpenModDataDir,
}: SkinsPageProps) {
  const toggleGroup = PAGE_GROUPS.skins[0];
  const toggleItems = toggleGroup.keys
    .map((k) => configMap.get(k))
    .filter((x): x is ConfigItem => Boolean(x));

  const totalSkins = Object.values(skinsDb.categories).reduce(
    (sum, list) => sum + Math.max(0, list.length - 1),
    0
  );

  return (
    <div class="page-container">
      {/* Global Skin & Anti-Censorship & Card Mod Toggles */}
      {toggleItems.length > 0 && (
        <div class="section-card">
          <div class="section-header">
            <div class="section-header-text">
              <div class="section-title-row">
                <h3 class="section-title">{toggleGroup.title}</h3>
                {toggleGroup.badge && <span class="section-badge">{toggleGroup.badge}</span>}
              </div>
              {toggleGroup.subtitle && <p class="section-subtitle">{toggleGroup.subtitle}</p>}
            </div>
          </div>
          <div class="section-body" style={{ paddingTop: 6, paddingBottom: 8 }}>
            <div class="settings-list">
              {toggleItems.map((item) => (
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
      )}

      {/* Searchable Skin Preference Selectors */}
      <div class="section-card">
        <div class="section-header">
          <div class="section-header-text">
            <div class="section-title-row">
              <h3 class="section-title">外观偏好替换</h3>
              <span class={`tag ${skinsDb.loaded ? "tag-success" : "tag-warning"}`}>
                {skinsDb.loaded ? `已加载 ${totalSkins} 项皮肤` : "未拉取皮肤库"}
              </span>
            </div>
            <p class="section-subtitle">
              支持按名称或 ID 实时搜索；若列表仅显示「不做修改」，点击右侧按钮即可直接触发游戏导出，无需重启
            </p>
          </div>
          <button
            type="button"
            class="btn btn-sm btn-primary"
            disabled={loadingSkins || (!online && !gameInfo.gamePath)}
            onClick={onDumpAndReloadSkins}
          >
            <IconRefresh size={14} className={loadingSkins ? "spin" : ""} />
            {loadingSkins ? "拉取中..." : online ? "一键拉取皮肤库" : "读取本地 skins.log"}
          </button>
        </div>

        <div class="section-body">
          {configMap.size === 0 ? (
            <div class="empty-state" style={{ padding: "20px 10px" }}>
              <span>请先连接 HsMod 或加载本地配置。</span>
            </div>
          ) : (
            <div class="skins-grid">
              {SKIN_FIELDS.map((field) => {
                const cfg = configMap.get(field.configKey);
                if (!cfg) return null;
                const entries = skinsDb.categories[field.category] ?? [
                  { id: "-1", name: "不做修改" },
                ];
                return (
                  <SkinCombobox
                    key={field.configKey}
                    title={field.title}
                    description={cfg.description}
                    note={field.note}
                    entries={entries}
                    value={cfg.value}
                    dirty={dirtyKeys.has(cfg.key)}
                    onChange={(nextId) => onChangeConfig(cfg.key, nextId)}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* HsSkins.cfg Hero Mapping Editor */}
      <HeroMappingEditor
        key={hsSkinsCfg.slice(0, 64) + hsSkinsCfg.length}
        rawContent={hsSkinsCfg}
        heroes={skinsDb.categories.hero ?? []}
        bgsHeroes={skinsDb.categories.bgsHero ?? []}
        onSave={onSaveHsSkinsCfg}
      />

      {/* HsMod 13.1 Card Art Mod Manager */}
      <ModTexturesManager
        modDataDir={gameInfo.modDataDir}
        hasGamePath={Boolean(gameInfo.gamePath)}
        items={modTextures}
        onRefresh={onRefreshModTextures}
        onImport={onImportModTextures}
        onDelete={onDeleteModTexture}
        onOpenFolder={onOpenModDataDir}
      />
    </div>
  );
}
