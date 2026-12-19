import { useMemo, useState } from "preact/hooks";
import type { SkinEntry } from "../api/bridge";
import { IconPlus, IconSave, IconTrash } from "./Icons";

interface HeroMappingEditorProps {
  rawContent: string;
  heroes: SkinEntry[];
  bgsHeroes: SkinEntry[];
  onSave: (nextContent: string) => Promise<void>;
}

interface MappingRow {
  sourceId: string;
  targetIds: string;
}

function parseMappings(raw: string): { comments: string[]; rows: MappingRow[] } {
  const comments: string[] = [];
  const rows: MappingRow[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith("#")) {
      comments.push(trimmed);
    } else if (trimmed.includes(":")) {
      const [src, dst] = trimmed.split(":", 2);
      if (src.trim() && dst.trim()) {
        rows.push({ sourceId: src.trim(), targetIds: dst.trim() });
      }
    }
  }
  return { comments, rows };
}

export function HeroMappingEditor({
  rawContent,
  heroes,
  bgsHeroes,
  onSave,
}: HeroMappingEditorProps) {
  const [mode, setMode] = useState<"visual" | "raw">("visual");
  const [draftRaw, setDraftRaw] = useState(rawContent);
  const [saving, setSaving] = useState(false);

  // Keep synced when external load arrives
  const parsed = useMemo(() => parseMappings(draftRaw), [draftRaw]);
  const allHeroes = useMemo(() => {
    const merged = [...heroes, ...bgsHeroes].filter((h) => h.id !== "-1");
    const map = new Map<string, string>();
    for (const h of merged) map.set(h.id, h.name);
    return { list: merged, map };
  }, [heroes, bgsHeroes]);

  const [newSrc, setNewSrc] = useState("");
  const [newDst, setNewDst] = useState("");

  const rebuildFromRows = (rows: MappingRow[]) => {
    const header =
      parsed.comments.length > 0
        ? parsed.comments
        : [
            "# 皮肤映射表（HsSkins.cfg）",
            "# 格式：原始皮肤ID:替换皮肤ID（多值用逗号分隔可随机替换）",
          ];
    const body = rows.map((r) => `${r.sourceId}:${r.targetIds}`);
    setDraftRaw([...header, ...body, ""].join("\n"));
  };

  const addMapping = () => {
    if (!newSrc.trim() || !newDst.trim()) return;
    const next = [...parsed.rows.filter((r) => r.sourceId !== newSrc.trim()), { sourceId: newSrc.trim(), targetIds: newDst.trim() }];
    rebuildFromRows(next);
    setNewSrc("");
    setNewDst("");
  };

  const removeMapping = (idx: number) => {
    rebuildFromRows(parsed.rows.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(draftRaw);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div class="section-card">
      <div class="section-header">
        <div class="section-header-text">
          <div class="section-title-row">
            <h3 class="section-title">英雄皮肤精准映射（HsSkins.cfg）</h3>
            <span class="section-badge">支持随机多皮</span>
          </div>
          <p class="section-subtitle">
            将指定原始英雄替换为任意目标皮肤（目标填入多个 ID 并用英文逗号分隔可实现每局随机）；保存后在游戏内按 F4 生效
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexShrink: 0 }}>
          <div class="segmented">
            <button
              type="button"
              class={`segmented-btn ${mode === "visual" ? "active" : ""}`}
              onClick={() => setMode("visual")}
            >
              可视化编辑
            </button>
            <button
              type="button"
              class={`segmented-btn ${mode === "raw" ? "active" : ""}`}
              onClick={() => setMode("raw")}
            >
              源码编辑
            </button>
          </div>
          <button
            type="button"
            class="btn btn-sm btn-primary"
            disabled={saving}
            onClick={handleSave}
          >
            <IconSave size={14} /> {saving ? "保存中..." : "应用映射"}
          </button>
        </div>
      </div>

      <div class="section-body">
        {mode === "visual" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-end" }}>
              <div class="field-group" style={{ flex: "1 1 180px" }}>
                <label class="field-label">原始英雄 ID</label>
                <input
                  type="text"
                  list="hs-hero-datalist"
                  class="text-input mono-input"
                  placeholder="例如 274（玛法里奥）"
                  value={newSrc}
                  onInput={(e) => setNewSrc((e.target as HTMLInputElement).value)}
                />
              </div>
              <div class="field-group" style={{ flex: "1 1 220px" }}>
                <label class="field-label">目标替换 ID（支持逗号分隔随机）</label>
                <input
                  type="text"
                  list="hs-hero-datalist"
                  class="text-input mono-input"
                  placeholder="例如 57761 或 57761,1066"
                  value={newDst}
                  onInput={(e) => setNewDst((e.target as HTMLInputElement).value)}
                />
              </div>
              <button type="button" class="btn btn-sm" onClick={addMapping}>
                <IconPlus size={14} /> 添加映射
              </button>
            </div>

            <datalist id="hs-hero-datalist">
              {allHeroes.list.slice(0, 300).map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </datalist>

            {parsed.rows.length === 0 ? (
              <div class="empty-state" style={{ padding: "20px 12px" }}>
                <span>暂无英雄映射规则，请在上方添加或切换至源码编辑。</span>
              </div>
            ) : (
              <table class="data-table">
                <thead>
                  <tr>
                    <th>原始英雄</th>
                    <th>替换为</th>
                    <th style={{ width: 64, textAlign: "right" }}>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {parsed.rows.map((row, idx) => {
                    const srcName = allHeroes.map.get(row.sourceId);
                    const dstNames = row.targetIds
                      .split(",")
                      .map((id) => {
                        const t = id.trim();
                        const n = allHeroes.map.get(t);
                        return n ? `${n} (${t})` : t;
                      })
                      .join(" / ");
                    return (
                      <tr key={`${row.sourceId}-${idx}`}>
                        <td>
                          <strong>{srcName ?? `ID ${row.sourceId}`}</strong>
                          {srcName && (
                            <span class="combobox-id" style={{ marginLeft: 6 }}>
                              #{row.sourceId}
                            </span>
                          )}
                        </td>
                        <td>{dstNames}</td>
                        <td style={{ textAlign: "right" }}>
                          <button
                            type="button"
                            class="icon-btn"
                            onClick={() => removeMapping(idx)}
                            title="删除规则"
                          >
                            <IconTrash size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        ) : (
          <textarea
            class="code-editor"
            rows={8}
            value={draftRaw}
            onInput={(e) => setDraftRaw((e.target as HTMLTextAreaElement).value)}
          />
        )}
      </div>
    </div>
  );
}
