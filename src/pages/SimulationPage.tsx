import type { ConfigItem } from "../api/bridge";
import { PAGE_GROUPS } from "../data/catalog";
import { ConfigRow } from "../components/ConfigControl";

interface SimulationPageProps {
  configMap: Map<string, ConfigItem>;
  dirtyKeys: Set<string>;
  onChangeConfig: (key: string, val: string) => void;
}

export function SimulationPage({
  configMap,
  dirtyKeys,
  onChangeConfig,
}: SimulationPageProps) {
  if (configMap.size === 0) {
    return (
      <div class="page-container">
        <div class="section-card">
          <div class="empty-state">
            <span>请先连接 HsMod 插件或加载本地配置后再使用模拟开包与设备伪装功能。</span>
          </div>
        </div>
      </div>
    );
  }

  const devicePreset = configMap.get("fakeDevicePreset")?.value ?? "Default";
  const isCustomDevice = devicePreset === "Custom";

  return (
    <div class="page-container">
      {PAGE_GROUPS.simulation.map((group) => {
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
                  {group.id === "sim-device" && !isCustomDevice && (
                    <span class="tag tag-neutral">预设模式：{devicePreset}</span>
                  )}
                </div>
                {group.subtitle && <p class="section-subtitle">{group.subtitle}</p>}
              </div>
            </div>
            <div class="section-body" style={{ paddingTop: 6, paddingBottom: 8 }}>
              <div class="settings-list">
                {items.map((item) => {
                  const disableCustomField =
                    group.id === "sim-device" &&
                    item.key !== "fakeDevicePreset" &&
                    !isCustomDevice;
                  return (
                    <ConfigRow
                      key={item.key}
                      item={item}
                      dirty={dirtyKeys.has(item.key)}
                      disabled={disableCustomField}
                      onChange={onChangeConfig}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
