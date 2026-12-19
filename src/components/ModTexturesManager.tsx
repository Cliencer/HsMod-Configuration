import type { ModTextureItem } from "../api/bridge";
import { IconFolder, IconImage, IconPlus, IconRefresh, IconTrash } from "./Icons";

interface ModTexturesManagerProps {
  modDataDir: string;
  hasGamePath: boolean;
  items: ModTextureItem[];
  onRefresh: () => void;
  onImport: () => void;
  onDelete: (fileName: string) => void;
  onOpenFolder: () => void;
}

export function ModTexturesManager({
  modDataDir,
  hasGamePath,
  items,
  onRefresh,
  onImport,
  onDelete,
  onOpenFolder,
}: ModTexturesManagerProps) {
  return (
    <div class="section-card">
      <div class="section-header">
        <div class="section-header-text">
          <div class="section-title-row">
            <h3 class="section-title">卡牌插画 MOD 管理（ModData）</h3>
            <span class="section-badge">HsMod 13.1 新增</span>
          </div>
          <p class="section-subtitle">
            支持 512×512 图片替换游戏内卡牌原画，放置后重启游戏或游戏内按 F4 自动生效
          </p>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button
            type="button"
            class="btn btn-sm"
            disabled={!hasGamePath}
            onClick={onImport}
          >
            <IconPlus size={14} /> 导入图片
          </button>
          <button
            type="button"
            class="btn btn-sm"
            disabled={!hasGamePath}
            onClick={onOpenFolder}
          >
            <IconFolder size={14} /> 打开 ModData
          </button>
          <button
            type="button"
            class="icon-btn"
            disabled={!hasGamePath}
            onClick={onRefresh}
            title="刷新列表"
          >
            <IconRefresh size={15} />
          </button>
        </div>
      </div>

      <div class="section-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div class="inline-notice info">
          <IconImage size={16} />
          <div>
            <strong>支持命名格式：</strong>
            <code>VAC_958.jpg</code>、<code>进化融合怪-VAC_958.jpg</code>、
            <code>异画-VAC_958.jpg</code>、<code>进化融合怪-异画-VAC_958.jpg</code>
            {modDataDir && (
              <div style={{ marginTop: 3, opacity: 0.85, fontFamily: "var(--font-mono)", fontSize: 11.5 }}>
                目录：{modDataDir}
              </div>
            )}
          </div>
        </div>

        {!hasGamePath ? (
          <div class="empty-state" style={{ padding: "18px 10px" }}>
            <span>请先在「常规设置」中设置炉石传说安装路径后管理本地插画 MOD。</span>
          </div>
        ) : items.length === 0 ? (
          <div class="empty-state" style={{ padding: "18px 10px" }}>
            <span>当前 ModData 目录暂无插画文件，点击上方「导入图片」即可添加。</span>
          </div>
        ) : (
          <table class="data-table">
            <thead>
              <tr>
                <th>文件名</th>
                <th>识别 CardID</th>
                <th>类型</th>
                <th>大小</th>
                <th style={{ width: 56, textAlign: "right" }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.fileName}>
                  <td style={{ fontWeight: 600 }}>{item.fileName}</td>
                  <td>
                    <code style={{ fontFamily: "var(--font-mono)", fontSize: 12 }}>{item.cardId}</code>
                  </td>
                  <td>
                    <span class={`tag ${item.isSignature ? "tag-info" : "tag-neutral"}`}>
                      {item.isSignature ? "异画" : "常规"}
                    </span>
                  </td>
                  <td style={{ color: "var(--text-muted)" }}>
                    {(item.size / 1024).toFixed(1)} KB
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <button
                      type="button"
                      class="icon-btn"
                      onClick={() => onDelete(item.fileName)}
                      title="删除此插画 MOD"
                    >
                      <IconTrash size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
