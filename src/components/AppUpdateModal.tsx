import type { AppUpdateInfo, InstallProgress } from "../api/bridge";
import { MIRROR_PRESETS } from "../data/catalog";
import { IconDownload, IconExternal, IconSparkles, IconX } from "./Icons";

interface AppUpdateModalProps {
  open: boolean;
  info: AppUpdateInfo | null;
  updating: boolean;
  progress: InstallProgress | null;
  mirrorPrefix: string;
  onMirrorChange: (val: string) => void;
  onUpdate: () => void;
  onSkipVersion: (version: string) => void;
  onOpenReleasePage: (url: string) => void;
  onClose: () => void;
}

export function AppUpdateModal({
  open,
  info,
  updating,
  progress,
  mirrorPrefix,
  onMirrorChange,
  onUpdate,
  onSkipVersion,
  onOpenReleasePage,
  onClose,
}: AppUpdateModalProps) {
  if (!open || !info) return null;

  const sizeMb =
    info.size > 0 ? `${(info.size / (1024 * 1024)).toFixed(2)} MB` : "单文件 EXE";

  return (
    <div class="modal-backdrop" onClick={() => !updating && onClose()}>
      <div
        class="modal-card"
        role="dialog"
        aria-modal="true"
        aria-label="发现管理器新版本"
        style={{ maxWidth: 500 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: "var(--accent-soft)",
                color: "var(--accent)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <IconSparkles size={18} />
            </span>
            <div>
              <h3 style={{ margin: 0, fontSize: 16 }}>发现新版本 v{info.latestVersion}</h3>
              <div class="setting-desc">
                HsMod 配置管理器可自动下载覆盖并重启至最新版本
              </div>
            </div>
          </div>
          <button
            type="button"
            class="icon-btn"
            disabled={updating}
            onClick={onClose}
            aria-label="关闭"
          >
            <IconX size={16} />
          </button>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr",
            gap: 10,
            padding: 12,
            borderRadius: "var(--radius-sm)",
            background: "var(--bg-surface-subtle)",
            border: "1px solid var(--border-subtle)",
            fontSize: 12.5,
          }}
        >
          <div>
            <div style={{ color: "var(--text-muted)" }}>当前版本</div>
            <div style={{ fontWeight: 700, marginTop: 2 }}>v{info.currentVersion}</div>
          </div>
          <div>
            <div style={{ color: "var(--text-muted)" }}>最新版本</div>
            <div style={{ fontWeight: 700, marginTop: 2, color: "var(--accent)" }}>
              v{info.latestVersion}
            </div>
          </div>
          <div>
            <div style={{ color: "var(--text-muted)" }}>文件大小</div>
            <div style={{ fontWeight: 700, marginTop: 2, fontVariantNumeric: "tabular-nums" }}>
              {sizeMb}
            </div>
          </div>
        </div>

        {info.releaseNotes && (
          <div class="field-group">
            <span class="field-label">更新说明</span>
            <div class="release-notes-box">{info.releaseNotes}</div>
          </div>
        )}

        <div class="field-group">
          <label class="field-label">下载加速镜像（可选）</label>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {MIRROR_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                disabled={updating}
                class={`preset-pill ${mirrorPrefix === p.value ? "active" : ""}`}
                onClick={() => onMirrorChange(p.value)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {updating && progress && (
          <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, fontWeight: 600 }}>
              <span>{progress.step}</span>
              <span style={{ fontVariantNumeric: "tabular-nums", color: "var(--accent)" }}>
                {progress.percent}%
              </span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style={{ width: `${progress.percent}%` }} />
            </div>
            <div class="setting-desc">{progress.detail}</div>
          </div>
        )}

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
            justifyContent: "space-between",
            alignItems: "center",
            paddingTop: 4,
          }}
        >
          <div style={{ display: "flex", gap: 6 }}>
            <button
              type="button"
              class="btn btn-sm btn-ghost"
              disabled={updating}
              onClick={() => onSkipVersion(info.latestVersion)}
            >
              忽略此版本
            </button>
            <button
              type="button"
              class="btn btn-sm btn-ghost"
              disabled={updating}
              onClick={() => onOpenReleasePage(info.releaseUrl)}
            >
              <IconExternal size={13} /> Release 页
            </button>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              class="btn btn-sm"
              disabled={updating}
              onClick={onClose}
            >
              稍后提醒
            </button>
            <button
              type="button"
              class="btn btn-sm btn-primary"
              disabled={updating || !info.downloadUrl}
              onClick={onUpdate}
            >
              <IconDownload size={14} />
              {updating ? "正在更新..." : "立即自动更新并重启"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
