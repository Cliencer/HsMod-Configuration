import { useMemo, useState } from "preact/hooks";
import type { BgStatRecord } from "../api/bridge";
import { IconRefresh } from "./Icons";

interface BgStatsPanelProps {
  records: BgStatRecord[];
  loading: boolean;
  onRefresh: () => void;
}

type ModeFilter = "solo" | "duo";
type PeriodFilter = "today" | "week" | "month" | "all";

function parseLocalDate(s: string): Date | null {
  const d = new Date(s.replace(" ", "T"));
  return Number.isNaN(d.getTime()) ? null : d;
}

export function BgStatsPanel({ records, loading, onRefresh }: BgStatsPanelProps) {
  const defaultMode: ModeFilter = useMemo(() => {
    const duoCount = records.filter((r) => r.duo).length;
    const soloCount = records.length - duoCount;
    return duoCount > soloCount ? "duo" : "solo";
  }, [records]);

  const [mode, setMode] = useState<ModeFilter>(defaultMode);
  const [period, setPeriod] = useState<PeriodFilter>("all");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const weekAgo = now.getTime() - 7 * 86400_000;
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    return records.filter((r) => {
      if (mode === "duo" ? !r.duo : r.duo) return false;
      if (period === "all") return true;
      const d = parseLocalDate(r.time);
      if (!d) return true;
      const ts = d.getTime();
      if (period === "today") return ts >= startOfToday;
      if (period === "week") return ts >= weekAgo;
      if (period === "month") return ts >= startOfMonth;
      return true;
    });
  }, [records, mode, period]);

  const metrics = useMemo(() => {
    const played = filtered.filter((r) => !r.synced && r.place > 0);
    const totalGames = played.length;
    const avgPlace =
      totalGames > 0
        ? played.reduce((acc, r) => acc + r.place, 0) / totalGames
        : 0;
    const topThreshold = mode === "duo" ? 2 : 4;
    const topRate =
      totalGames > 0
        ? (played.filter((r) => r.place <= topThreshold).length / totalGames) * 100
        : 0;
    const netDelta = filtered.reduce((acc, r) => acc + r.delta, 0);
    const currentMmr =
      filtered.length > 0 ? filtered[filtered.length - 1].ratingAfter : null;

    // Hero breakdown
    const heroMap = new Map<string, { games: number; placeSum: number; delta: number; firsts: number }>();
    for (const r of played) {
      const h = r.hero || "未知英雄";
      const cur = heroMap.get(h) || { games: 0, placeSum: 0, delta: 0, firsts: 0 };
      cur.games += 1;
      cur.placeSum += r.place;
      cur.delta += r.delta;
      if (r.place === 1) cur.firsts += 1;
      heroMap.set(h, cur);
    }
    const byHero = Array.from(heroMap.entries())
      .map(([hero, s]) => ({
        hero,
        games: s.games,
        avgPlace: s.placeSum / s.games,
        delta: s.delta,
        firsts: s.firsts,
      }))
      .sort((a, b) => b.games - a.games || a.avgPlace - b.avgPlace);

    return { totalGames, avgPlace, topRate, netDelta, currentMmr, byHero, topThreshold };
  }, [filtered, mode]);

  // SVG Chart geometry
  const chart = useMemo(() => {
    if (filtered.length === 0) return null;
    const w = 720;
    const h = 210;
    const padL = 52;
    const padR = 20;
    const padT = 22;
    const padB = 28;
    const values = filtered.map((r) => r.ratingAfter);
    const minV = Math.min(...values, filtered[0].ratingBefore);
    const maxV = Math.max(...values, filtered[0].ratingBefore);
    const span = Math.max(maxV - minV, 40);
    const yMin = minV - span * 0.12;
    const yMax = maxV + span * 0.12;

    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const toX = (i: number) =>
      filtered.length === 1
        ? padL + plotW / 2
        : padL + (i / (filtered.length - 1)) * plotW;
    const toY = (v: number) => padT + ((yMax - v) / (yMax - yMin)) * plotH;

    const points = filtered.map((r, i) => ({
      x: toX(i),
      y: toY(r.ratingAfter),
      rec: r,
    }));

    const linePath = points
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(" ");
    const areaPath =
      points.length > 1
        ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(h - padB).toFixed(1)} L ${points[0].x.toFixed(1)} ${(h - padB).toFixed(1)} Z`
        : "";

    const yTicks = [0, 0.5, 1].map((t) => {
      const val = Math.round(yMin + (yMax - yMin) * (1 - t));
      return { val, y: padT + t * plotH };
    });

    return { w, h, padL, padR, padB, points, linePath, areaPath, yTicks };
  }, [filtered]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Filters */}
      <div
        class="section-card"
        style={{
          padding: "12px 16px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div class="segmented" role="tablist" aria-label="酒馆模式">
            <button
              type="button"
              class={`segmented-btn ${mode === "solo" ? "active" : ""}`}
              onClick={() => setMode("solo")}
            >
              单人模式
            </button>
            <button
              type="button"
              class={`segmented-btn ${mode === "duo" ? "active" : ""}`}
              onClick={() => setMode("duo")}
            >
              双人模式
            </button>
          </div>
          <div class="segmented" role="tablist" aria-label="时间范围">
            {(
              [
                ["today", "今天"],
                ["week", "近 7 天"],
                ["month", "本月"],
                ["all", "全部"],
              ] as [PeriodFilter, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                class={`segmented-btn ${period === id ? "active" : ""}`}
                onClick={() => setPeriod(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <button type="button" class="btn btn-sm" onClick={onRefresh} disabled={loading}>
          <IconRefresh size={14} className={loading ? "spin" : ""} /> 刷新战绩
        </button>
      </div>

      {/* KPI Strip */}
      <div class="kpi-strip">
        <div class="kpi-tile">
          <span class="kpi-label">当前 MMR</span>
          <span class="kpi-value">{metrics.currentMmr ?? "—"}</span>
        </div>
        <div class="kpi-tile">
          <span class="kpi-label">净分变化</span>
          <span
            class="kpi-value"
            style={{
              color:
                metrics.netDelta > 0
                  ? "var(--success)"
                  : metrics.netDelta < 0
                    ? "var(--danger)"
                    : "var(--text-primary)",
            }}
          >
            {metrics.netDelta > 0 ? `+${metrics.netDelta}` : metrics.netDelta}
          </span>
        </div>
        <div class="kpi-tile">
          <span class="kpi-label">有效对局</span>
          <span class="kpi-value">{metrics.totalGames} 场</span>
        </div>
        <div class="kpi-tile">
          <span class="kpi-label">平均名次</span>
          <span class="kpi-value">
            {metrics.totalGames > 0 ? metrics.avgPlace.toFixed(2) : "—"}
          </span>
        </div>
        <div class="kpi-tile">
          <span class="kpi-label">吃分率（前 {metrics.topThreshold}）</span>
          <span class="kpi-value">
            {metrics.totalGames > 0 ? `${metrics.topRate.toFixed(1)}%` : "—"}
          </span>
        </div>
      </div>

      {/* SVG MMR Trend Chart */}
      <div class="section-card">
        <div class="section-header">
          <div class="section-header-text">
            <h3 class="section-title">MMR 走势曲线</h3>
            <p class="section-subtitle">
              数据源：HsMod 13.1 内置对局统计（BepInEx/HsMod/bg_session.csv）
            </p>
          </div>
          {hoveredIdx !== null && chart && chart.points[hoveredIdx] && (
            <div class="tag tag-neutral">
              <span>{chart.points[hoveredIdx].rec.hero || "对账同步"}</span>
              <span>·</span>
              <span>
                {chart.points[hoveredIdx].rec.synced
                  ? "同步"
                  : `第 ${chart.points[hoveredIdx].rec.place} 名`}
              </span>
              <span>·</span>
              <strong>{chart.points[hoveredIdx].rec.ratingAfter}</strong>
              <span
                style={{
                  color:
                    chart.points[hoveredIdx].rec.delta >= 0
                      ? "var(--success)"
                      : "var(--danger)",
                }}
              >
                ({chart.points[hoveredIdx].rec.delta >= 0 ? "+" : ""}
                {chart.points[hoveredIdx].rec.delta})
              </span>
            </div>
          )}
        </div>
        <div class="section-body">
          {!chart ? (
            <div class="empty-state">
              <span>当前筛选条件下暂无酒馆战棋对局记录。</span>
              <span style={{ fontSize: 12 }}>
                请在「对战增强」中开启「对局统计」并进行排名酒馆对局。
              </span>
            </div>
          ) : (
            <svg
              viewBox={`0 0 ${chart.w} ${chart.h}`}
              style={{ width: "100%", height: "auto", display: "block", overflow: "visible" }}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <defs>
                <linearGradient id="mmrFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.24" />
                  <stop offset="100%" stop-color="var(--accent)" stop-opacity="0.01" />
                </linearGradient>
              </defs>

              {chart.yTicks.map((t) => (
                <g key={t.val}>
                  <line
                    x1={chart.padL}
                    x2={chart.w - chart.padR}
                    y1={t.y}
                    y2={t.y}
                    stroke="var(--border-subtle)"
                    stroke-dasharray="4 4"
                  />
                  <text
                    x={chart.padL - 8}
                    y={t.y + 4}
                    text-anchor="end"
                    fill="var(--text-muted)"
                    font-size="11"
                  >
                    {t.val}
                  </text>
                </g>
              ))}

              {chart.areaPath && <path d={chart.areaPath} fill="url(#mmrFill)" />}
              <path
                d={chart.linePath}
                fill="none"
                stroke="var(--accent)"
                stroke-width="2.5"
                stroke-linecap="round"
                stroke-linejoin="round"
                class="chart-line-path"
              />

              {chart.points.map((p, idx) => {
                const isUp = p.rec.delta >= 0;
                const active = hoveredIdx === idx;
                return (
                  <g
                    key={`${p.rec.time}-${idx}`}
                    style={{ cursor: "pointer" }}
                    onMouseEnter={() => setHoveredIdx(idx)}
                  >
                    <circle cx={p.x} cy={p.y} r={14} fill="transparent" />
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={active ? 6 : 4}
                      fill={isUp ? "var(--success)" : "var(--danger)"}
                      stroke="var(--bg-surface)"
                      stroke-width="2"
                      style={{ transition: "r 140ms ease" }}
                    />
                  </g>
                );
              })}
            </svg>
          )}
        </div>
      </div>

      {/* Per-Hero Table & Recent Matches */}
      {metrics.byHero.length > 0 && (
        <div class="hero-grid">
          <div class="section-card">
            <div class="section-header">
              <h3 class="section-title">按英雄统计</h3>
            </div>
            <div class="section-body" style={{ paddingTop: 6 }}>
              <table class="data-table">
                <thead>
                  <tr>
                    <th>英雄</th>
                    <th>场次</th>
                    <th>吃鸡</th>
                    <th>均名次</th>
                    <th style={{ textAlign: "right" }}>净分</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics.byHero.slice(0, 10).map((h) => (
                    <tr key={h.hero}>
                      <td style={{ fontWeight: 600 }}>{h.hero}</td>
                      <td>{h.games}</td>
                      <td>{h.firsts}</td>
                      <td>{h.avgPlace.toFixed(2)}</td>
                      <td
                        style={{
                          textAlign: "right",
                          fontWeight: 600,
                          color: h.delta >= 0 ? "var(--success)" : "var(--danger)",
                        }}
                      >
                        {h.delta >= 0 ? `+${h.delta}` : h.delta}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div class="section-card">
            <div class="section-header">
              <h3 class="section-title">最近对局记录</h3>
            </div>
            <div class="section-body" style={{ paddingTop: 6 }}>
              <table class="data-table">
                <thead>
                  <tr>
                    <th>时间</th>
                    <th>英雄</th>
                    <th>名次</th>
                    <th style={{ textAlign: "right" }}>分数变化</th>
                  </tr>
                </thead>
                <tbody>
                  {[...filtered]
                    .reverse()
                    .slice(0, 10)
                    .map((r, idx) => (
                      <tr key={`${r.time}-${idx}`}>
                        <td style={{ color: "var(--text-muted)", fontSize: 12 }}>
                          {r.time.slice(5, 16)}
                        </td>
                        <td style={{ fontWeight: 500 }}>{r.hero || (r.synced ? "MMR 对账" : "—")}</td>
                        <td>
                          {r.synced ? (
                            <span class="tag tag-neutral">同步</span>
                          ) : (
                            <span
                              class={`tag ${r.place <= metrics.topThreshold ? "tag-success" : "tag-danger"}`}
                            >
                              #{r.place}
                            </span>
                          )}
                        </td>
                        <td
                          style={{
                            textAlign: "right",
                            fontWeight: 600,
                            color: r.delta >= 0 ? "var(--success)" : "var(--danger)",
                          }}
                        >
                          {r.ratingAfter} ({r.delta >= 0 ? `+${r.delta}` : r.delta})
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
