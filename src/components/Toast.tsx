import { IconAlert, IconCheck, IconX } from "./Icons";

export interface ToastItem {
  id: number;
  kind: "success" | "error" | "info";
  message: string;
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div class="toast-stack" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} class={`toast ${t.kind}`}>
          <span
            style={{
              color:
                t.kind === "success"
                  ? "var(--success)"
                  : t.kind === "error"
                    ? "var(--danger)"
                    : "var(--info)",
              display: "inline-flex",
            }}
          >
            {t.kind === "success" ? <IconCheck size={16} /> : <IconAlert size={16} />}
          </span>
          <span style={{ flex: 1 }}>{t.message}</span>
          <button
            class="icon-btn"
            style={{ width: 24, height: 24 }}
            onClick={() => onDismiss(t.id)}
            aria-label="关闭通知"
          >
            <IconX size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
