import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { SkinEntry } from "../api/bridge";
import { IconChevronDown } from "./Icons";

interface SkinComboboxProps {
  title: string;
  description?: string;
  note?: string;
  entries: SkinEntry[];
  value: string;
  dirty?: boolean;
  onChange: (nextId: string) => void;
}

export function SkinCombobox({
  title,
  description,
  note,
  entries,
  value,
  dirty,
  onChange,
}: SkinComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => searchRef.current?.focus(), 10);
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const selectedEntry = useMemo(
    () => entries.find((e) => e.id === value),
    [entries, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.slice(0, 120);
    return entries
      .filter(
        (e) =>
          e.name.toLowerCase().includes(q) ||
          e.id.toLowerCase().includes(q) ||
          (e.subName && e.subName.toLowerCase().includes(q))
      )
      .slice(0, 120);
  }, [entries, query]);

  return (
    <div class={`skin-card ${dirty ? "is-dirty" : ""}`} ref={containerRef}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
        <span class="setting-name">{title}</span>
        <span class="combobox-id">ID: {value}</span>
      </div>
      <div class={`combobox ${open ? "open" : ""}`}>
        <button
          type="button"
          class="combobox-btn"
          onClick={() => {
            setOpen((v) => !v);
            setQuery("");
          }}
        >
          <span class="combobox-val">
            {selectedEntry ? selectedEntry.name : value === "-1" ? "不做修改" : `自定义 (#${value})`}
          </span>
          <IconChevronDown
            size={15}
            className={open ? "rotated" : ""}
          />
        </button>

        {open && (
          <div class="combobox-popover">
            <input
              ref={searchRef}
              type="text"
              class="combobox-search"
              placeholder={`搜索 ${entries.length} 项皮肤或输入 ID...`}
              value={query}
              onInput={(e) => setQuery((e.target as HTMLInputElement).value)}
            />
            <div class="combobox-list">
              {filtered.length === 0 ? (
                <div style={{ padding: "14px 10px", textAlign: "center", fontSize: 12, color: "var(--text-muted)" }}>
                  未匹配到皮肤
                  {/^-?\d+$/.test(query.trim()) && (
                    <div style={{ marginTop: 8 }}>
                      <button
                        type="button"
                        class="btn btn-sm btn-primary"
                        onClick={() => {
                          onChange(query.trim());
                          setOpen(false);
                        }}
                      >
                        直接使用 ID: {query.trim()}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                filtered.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    class={`combobox-option ${entry.id === value ? "selected" : ""}`}
                    onClick={() => {
                      onChange(entry.id);
                      setOpen(false);
                    }}
                  >
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {entry.name}
                    </span>
                    <span class="combobox-id">{entry.id}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>
      {(note || description) && (
        <div class="setting-desc" style={{ fontSize: 11.5 }}>
          {note || description}
        </div>
      )}
    </div>
  );
}
