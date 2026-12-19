import { useEffect, useState } from "preact/hooks";
import type { ConfigItem } from "../api/bridge";
import { COMMON_UNITY_KEYS, keyboardEventToUnityShortcut } from "../data/catalog";

interface KeyCaptureModalProps {
  item: ConfigItem | null;
  onClose: () => void;
  onConfirm: (key: string, nextShortcut: string) => void;
}

export function KeyCaptureModal({ item, onClose, onConfirm }: KeyCaptureModalProps) {
  const [value, setValue] = useState("");

  useEffect(() => {
    if (!item) return;
    setValue(item.value || "None");

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement &&
        (document.activeElement.tagName === "INPUT" || document.activeElement.tagName === "SELECT")
      ) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Escape") {
        onClose();
        return;
      }
      const mapped = keyboardEventToUnityShortcut(e);
      if (mapped) {
        setValue(mapped);
      }
    };

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [item, onClose]);

  if (!item) return null;

  const parts = value
    .split("+")
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div class="modal-backdrop" onClick={onClose}>
      <div
        class="modal-card"
        role="dialog"
        aria-modal="true"
        aria-label={`设置快捷键：${item.name}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <h3 style={{ margin: "0 0 4px", fontSize: 16 }}>设置快捷键：{item.name}</h3>
          <div class="setting-desc">{item.description}</div>
        </div>

        <div class="capture-stage">
          <div class="keycap-group" style={{ transform: "scale(1.18)" }}>
            {parts.length === 0 || (parts.length === 1 && parts[0] === "None") ? (
              <span class="keycap" style={{ color: "var(--text-muted)" }}>
                None (未绑定)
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
          </div>
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
            直接按下目标键盘组合键（支持 Ctrl / Shift / Alt），按 Esc 取消
          </span>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input
            type="text"
            class="text-input mono-input"
            style={{ flex: 1 }}
            value={value}
            placeholder="例如：D + LeftControl 或 Mouse0"
            onInput={(e) => setValue((e.target as HTMLInputElement).value)}
          />
          <select
            class="select-input"
            style={{ width: 132 }}
            value=""
            onChange={(e) => {
              const v = (e.target as HTMLSelectElement).value;
              if (v) setValue(v);
            }}
          >
            <option value="">常用按键...</option>
            {COMMON_UNITY_KEYS.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
          <button type="button" class="btn btn-sm btn-ghost" onClick={() => setValue("None")}>
            清除绑定
          </button>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" class="btn btn-sm" onClick={onClose}>
              取消
            </button>
            <button
              type="button"
              class="btn btn-sm btn-primary"
              onClick={() => {
                onConfirm(item.key, value.trim() || "None");
                onClose();
              }}
            >
              确认修改
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
