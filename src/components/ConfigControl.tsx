import type { ConfigItem } from "../api/bridge";
import { ENUM_LABELS } from "../data/catalog";

interface ConfigControlProps {
  item: ConfigItem;
  dirty: boolean;
  disabled?: boolean;
  onChange: (key: string, nextValue: string) => void;
  onEditShortcut?: (item: ConfigItem) => void;
}

const GEAR_PRESETS = ["0", "2", "4", "8"];

export function ConfigRow({
  item,
  dirty,
  disabled,
  onChange,
  onEditShortcut,
}: ConfigControlProps) {
  const isBool = item.valueType === "bool";
  const isNumeric =
    item.valueType === "int" || item.valueType === "long" || item.valueType === "float";
  const isEnum = item.valueType === "enum" && (item.enumValues?.length ?? 0) > 0;
  const isKeyboard = item.valueType === "keyboard";
  const boolChecked = item.value.toLowerCase() === "true";

  const renderControl = () => {
    if (isBool) {
      return (
        <button
          type="button"
          role="switch"
          aria-checked={boolChecked}
          aria-label={item.name}
          disabled={disabled}
          class={`switch ${boolChecked ? "checked" : ""}`}
          onClick={() => onChange(item.key, boolChecked ? "false" : "true")}
        >
          <span class="switch-thumb" />
        </button>
      );
    }

    if (isEnum) {
      return (
        <select
          class="select-input"
          value={item.value}
          disabled={disabled}
          onChange={(e) => onChange(item.key, (e.target as HTMLSelectElement).value)}
          style={{ minWidth: 168, maxWidth: 230 }}
        >
          {(item.enumValues ?? []).map((opt) => (
            <option key={opt} value={opt}>
              {ENUM_LABELS[opt] ? `${ENUM_LABELS[opt]} (${opt})` : opt}
            </option>
          ))}
        </select>
      );
    }

    if (isNumeric) {
      const step = item.valueType === "float" ? "0.5" : "1";
      return (
        <div class="number-wrap">
          {item.key === "timeGear" && (
            <div class="preset-pills" aria-label="快捷倍率">
              {GEAR_PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  disabled={disabled}
                  class={`preset-pill ${parseFloat(item.value) === parseFloat(p) ? "active" : ""}`}
                  onClick={() => onChange(item.key, p)}
                >
                  {p === "0" ? "1x" : `${p}x`}
                </button>
              ))}
            </div>
          )}
          <input
            type="number"
            class="text-input number-input"
            value={item.value}
            step={step}
            min={item.min ?? undefined}
            max={item.max ?? undefined}
            disabled={disabled}
            onInput={(e) => onChange(item.key, (e.target as HTMLInputElement).value)}
          />
        </div>
      );
    }

    if (isKeyboard) {
      const parts = item.value
        .split("+")
        .map((s) => s.trim())
        .filter(Boolean);
      return (
        <button
          type="button"
          class="shortcut-trigger"
          disabled={disabled}
          onClick={() => onEditShortcut?.(item)}
          title="点击修改快捷键"
        >
          <span class="keycap-group">
            {parts.length === 0 || (parts.length === 1 && parts[0] === "None") ? (
              <span class="keycap" style={{ color: "var(--text-muted)" }}>
                未绑定
              </span>
            ) : (
              parts.map((part, idx) => (
                <>
                  {idx > 0 && <span class="keycap-plus">+</span>}
                  <kbd class="keycap" key={`${part}-${idx}`}>
                    {part}
                  </kbd>
                </>
              ))
            )}
          </span>
        </button>
      );
    }

    return (
      <input
        type="text"
        class="text-input"
        style={{ width: 220 }}
        value={item.value}
        disabled={disabled}
        onInput={(e) => onChange(item.key, (e.target as HTMLInputElement).value)}
      />
    );
  };

  return (
    <div class={`setting-row ${dirty ? "is-dirty" : ""}`} data-config-key={item.key}>
      <div class="setting-info">
        <div class="setting-name-line">
          <span class="setting-name">{item.name}</span>
          {dirty && <span class="setting-dirty-dot" title="已修改，待保存" />}
          {item.isAdvanced && <span class="tag tag-warning">高级</span>}
        </div>
        {item.description && <div class="setting-desc">{item.description}</div>}
      </div>
      <div class="setting-control">{renderControl()}</div>
    </div>
  );
}
