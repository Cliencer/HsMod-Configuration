import { useState } from "preact/hooks";
import type { GameInfo, InstallProgress, ReleaseInfo } from "../api/bridge";
import { MIRROR_PRESETS } from "../data/catalog";
import { IconAlert, IconDownload, IconTrash, IconX } from "./Icons";

interface InstallModalProps {
  open: boolean;
  gameInfo: GameInfo;
  latestRelease: ReleaseInfo | null;
  gameRunning: boolean;
  installing: boolean;
  progress: InstallProgress | null;
  mirrorPrefix: string;
  onMirrorChange: (val: string) => void;
  onInstall: (mode: "full" | "update_only", preserveConfig: boolean) => void;
  onUninstall: (keepConfig: boolean) => void;
  onClose: () => void;
}

export function InstallModal({
  open,
  gameInfo,
  latestRelease,
  gameRunning,
  installing,
  progress,
  mirrorPrefix,
  onMirrorChange,
  onInstall,
  onUninstall,
  onClose,
}: InstallModalProps) {
  const [preserveConfig, setPreserveConfig] = useState(true);
  const [confirmUninstall, setConfirmUninstall] = useState(false);

  if (!open) return null;

  const isCustomMirror = !MIRROR_PRESETS.some((p) => p.value === mirrorPrefix);

  return (
    <div class="modal-backdrop" onClick={() => !installing && onClose()}>
      <div
        class="modal-card"
        role="dialog"
        aria-modal="true"
        aria-label="安装与更新 HsMod 插件"
        style={{ maxWidth: 520 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 16 }}>安装与更新 HsMod 插件</h3>
            <div class="setting-desc">
              自动同步最新 BepInEx 5 (x64)、UnstrippedCorlib 与 HsMod.dll
            </div>
          </div>
          <button
            type="button"
            class="icon-btn"
            disabled={installing}
            onClick={onClose}
            aria-label="关闭"
          >
            <IconX size={16} />
          </button>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 10,
            padding: 12,
            borderRadius: "var(--radius-sm)",
            background: "var(--bg-surface-subtle)",
            border: "1px solid var(--border-subtle)",
            fontSize: 12.5,
          }}
        >
          <div>
            <div style={{ color: "var(--text-muted)" }}>当前本地版本</div>
            <div style={{ fontWeight: 700, marginTop: 2 }}>
              {gameInfo.hsmodVersion ?? "未安装"}
            </div>
          </div>
          <div>
            <div style={{ color: "var(--text-muted)" }}>GitHub 最新版本</div>
            <div style={{ fontWeight: 700, marginTop: 2, color: "var(--accent)" }}>
              {latestRelease ? `${latestRelease.version} (${latestRelease.sourceRepo})` : "查询中..."}
            </div>
          </div>
        </div>

        {gameRunning && (
          <div class="inline-notice warning">
            <IconAlert size={16} />
            <span>检测到炉石传说正在运行，安装或覆盖 DLL 前请先完全关闭游戏进程。</span>
          </div>
        )}

        {gameInfo.hasNonAsciiPath && (
          <div class="inline-notice warning">
            <IconAlert size={16} />
            <span>游戏路径包含非英文字符，BepInEx 要求炉石安装目录仅包含英文字符，否则插件可能无法加载。</span>
          </div>
        )}

        <div class="field-group">
          <label class="field-label">GitHub 下载加速镜像（国内网络推荐）</label>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {MIRROR_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                disabled={installing}
                class={`preset-pill ${mirrorPrefix === p.value ? "active" : ""}`}
                onClick={() => onMirrorChange(p.value)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <input
            type="text"
            class="text-input mono-input"
            style={{ marginTop: 4 }}
            disabled={installing}
            placeholder="留空为直连，或填写自定义镜像前缀如 https://gh-proxy.com/"
            value={isCustomMirror ? mirrorPrefix : mirrorPrefix}
            onInput={(e) => onMirrorChange((e.target as HTMLInputElement).value)}
          />
        </div>

        <label
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "8px 12px",
            borderRadius: "var(--radius-sm)",
            background: "var(--bg-surface-subtle)",
            cursor: installing ? "not-allowed" : "pointer",
          }}
        >
          <div>
            <div style={{ fontSize: 13, fontWeight: 600 }}>保留现有配置与酒馆战绩</div>
            <div class="setting-desc">完整重装时自动备份并还原 HsMod.cfg、HsSkins.cfg 与 bg_session.csv</div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preserveConfig}
            disabled={installing}
            class={`switch ${preserveConfig ? "checked" : ""}`}
            onClick={() => setPreserveConfig((v) => !v)}
          >
            <span class="switch-thumb" />
          </button>
        </label>

        {installing && progress && (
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

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "space-between", paddingTop: 4 }}>
          {gameInfo.bepinexInstalled ? (
            confirmUninstall ? (
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <button
                  type="button"
                  class="btn btn-sm btn-danger-ghost"
                  disabled={installing || gameRunning}
                  onClick={() => {
                    setConfirmUninstall(false);
                    onUninstall(preserveConfig);
                  }}
                >
                  确认卸载 BepInEx
                </button>
                <button
                  type="button"
                  class="btn btn-sm btn-ghost"
                  onClick={() => setConfirmUninstall(false)}
                >
                  取消
                </button>
              </div>
            ) : (
              <button
                type="button"
                class="btn btn-sm btn-danger-ghost"
                disabled={installing || gameRunning}
                onClick={() => setConfirmUninstall(true)}
              >
                <IconTrash size={14} /> 卸载插件
              </button>
            )
          ) : (
            <span />
          )}

          <div style={{ display: "flex", gap: 8 }}>
            {gameInfo.bepinexInstalled && (
              <button
                type="button"
                class="btn btn-sm"
                disabled={installing || gameRunning || !gameInfo.gamePath}
                onClick={() => onInstall("update_only", preserveConfig)}
              >
                <IconDownload size={14} /> 仅更新 HsMod.dll
              </button>
            )}
            <button
              type="button"
              class="btn btn-sm btn-primary"
              disabled={installing || gameRunning || !gameInfo.gamePath}
              onClick={() => onInstall("full", preserveConfig)}
            >
              <IconDownload size={14} />
              {gameInfo.bepinexInstalled ? "完整重装 BepInEx + HsMod" : "一键完整安装"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
