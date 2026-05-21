import Link from "next/link";
import type { ReactNode } from "react";
import { analyzePages, type PageRecommendation, type RecommendationKind } from "site-prune";
import { createDashboardSummary } from "site-prune/dashboard";
import { sitePruneAdapter } from "../../lib/site-prune";
import { ScreamingFrogImportForm } from "./import-form";

type SearchParams = Record<string, string | string[] | undefined>;

const kinds: Array<RecommendationKind | "ALL"> = ["ALL", "KEEP", "IMPROVE", "MERGE", "NOINDEX", "DELETE", "LINK_MORE"];

export default async function SitePrunePage({ searchParams }: { searchParams?: Promise<SearchParams> }) {
  const params: SearchParams = (await searchParams) ?? {};
  const today = new Date().toISOString().slice(0, 10);
  const defaultFrom = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const from = readParam(params.from) || defaultFrom;
  const to = readParam(params.to) || today;
  const query = readParam(params.q).toLowerCase();
  const kind = normalizeKind(readParam(params.kind));
  const selectedPath = readParam(params.path);
  const sort = normalizeSort(readParam(params.sort));
  const order = readParam(params.order) === "asc" ? "asc" : "desc";

  const stats = await sitePruneAdapter.listPageDailyStats({ from, to });
  const crawl = (await sitePruneAdapter.listCrawlPages?.()) ?? [];
  const recommendations = analyzePages(stats, crawl);
  const filtered = sortRows(
    recommendations.filter((row) => {
    const matchesKind = kind === "ALL" || row.kind === kind;
    const matchesQuery = !query || row.path.toLowerCase().includes(query);
    return matchesKind && matchesQuery;
    }),
    sort,
    order
  );
  const selected = recommendations.find((row) => row.path === selectedPath) ?? filtered[0] ?? null;
  const summary = createDashboardSummary(filtered);

  return (
    <main style={{ maxWidth: 1180, margin: "0 auto", padding: 24, fontFamily: "system-ui, sans-serif" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 24 }}>
        <div>
          <h1 style={{ fontSize: 28, margin: "0 0 8px" }}>SitePrune</h1>
          <p style={{ color: "#555", margin: 0 }}>Content pruning recommendations from events and crawl data</p>
        </div>
        <Link href="/" style={{ color: "#222" }}>
          Example page
        </Link>
      </header>

      <section style={{ margin: "24px 0", padding: 16, border: "1px solid #ddd", borderRadius: 8, background: "#fff" }}>
        <ScreamingFrogImportForm />
      </section>

      <form
        action="/site-prune"
        style={{
          display: "grid",
          gridTemplateColumns: "1.2fr 150px 150px 180px auto",
          gap: 10,
          alignItems: "end",
          marginBottom: 20
        }}
      >
        <Label text="Path search">
          <input name="q" defaultValue={query} style={inputStyle} />
        </Label>
        <Label text="From">
          <input name="from" type="date" defaultValue={from} style={inputStyle} />
        </Label>
        <Label text="To">
          <input name="to" type="date" defaultValue={to} style={inputStyle} />
        </Label>
        <Label text="Decision">
          <select name="kind" defaultValue={kind} style={inputStyle}>
            {kinds.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </Label>
        <button type="submit" style={buttonStyle}>
          Apply
        </button>
      </form>

      <section style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 12, marginBottom: 12 }}>
        <Metric label="Pages" value={summary.totalPages} />
        <Metric label="Average score" value={summary.averageScore} />
        <Metric label="Delete candidates" value={summary.byKind.DELETE} />
      </section>

      <section style={{ display: "grid", gridTemplateColumns: "repeat(6, minmax(0, 1fr))", gap: 8, marginBottom: 24 }}>
        {Object.entries(summary.byKind).map(([item, count]) => (
          <Metric key={item} label={item} value={count} compact />
        ))}
      </section>

      {filtered.length === 0 ? (
        <EmptyState />
      ) : (
        <section style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.4fr) minmax(320px, 0.8fr)", gap: 20 }}>
          <RecommendationTable rows={filtered} params={{ from, to, q: query, kind, sort, order }} />
          {selected ? <PageDetail recommendation={selected} /> : null}
        </section>
      )}
    </main>
  );
}

function RecommendationTable({
  rows,
  params
}: {
  rows: PageRecommendation[];
  params: {
    from: string;
    to: string;
    q: string;
    kind: RecommendationKind | "ALL";
    sort: SortKey;
    order: "asc" | "desc";
  };
}) {
  return (
    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14, background: "#fff" }}>
      <thead>
        <tr>
          <SortTh label="Path" sortKey="path" params={params} />
          <SortTh label="Score" sortKey="score" params={params} />
          <SortTh label="Decision" sortKey="kind" params={params} />
          <SortTh label="PV" sortKey="pv" params={params} />
          <SortTh label="Scroll" sortKey="scroll" params={params} />
          <SortTh label="CTA" sortKey="cta" params={params} />
          <SortTh label="Inlinks" sortKey="inlinks" params={params} />
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.path}>
            <Td>
              <Link href={`/site-prune?${toQuery({ ...params, path: row.path })}`} style={{ color: "#111" }}>
                {row.path}
              </Link>
            </Td>
            <Td>{row.score}</Td>
            <Td>{row.kind}</Td>
            <Td>{formatPercent(row.metrics.pvRatio)}</Td>
            <Td>{formatPercent(row.metrics.avgScroll)}</Td>
            <Td>{formatPercent(row.metrics.ctaRatio)}</Td>
            <Td>{row.crawl?.inlinks ?? "-"}</Td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function PageDetail({ recommendation }: { recommendation: PageRecommendation }) {
  return (
    <aside style={{ border: "1px solid #ddd", borderRadius: 8, padding: 16, background: "#fff" }}>
      <h2 style={{ fontSize: 18, margin: "0 0 8px", overflowWrap: "anywhere" }}>{recommendation.path}</h2>
      <p style={{ margin: "0 0 16px", color: "#555" }}>
        {recommendation.kind} · score {recommendation.score}
      </p>
      <dl style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, margin: 0 }}>
        <Stat label="PV share" value={formatPercent(recommendation.metrics.pvRatio)} />
        <Stat label="Active share" value={formatPercent(recommendation.metrics.activeRatio)} />
        <Stat label="Click share" value={formatPercent(recommendation.metrics.clickRatio)} />
        <Stat label="CTA share" value={formatPercent(recommendation.metrics.ctaRatio)} />
        <Stat label="Scroll" value={formatPercent(recommendation.metrics.avgScroll)} />
        <Stat label="Exit" value={formatPercent(recommendation.metrics.exitRatio)} />
        <Stat label="Inlinks" value={recommendation.crawl?.inlinks ?? "-"} />
        <Stat label="Words" value={recommendation.crawl?.wordCount ?? "-"} />
      </dl>
      <h3 style={{ fontSize: 14, marginTop: 18 }}>Reasons</h3>
      <ul style={{ paddingLeft: 18, lineHeight: 1.6 }}>
        {recommendation.reasons.map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>
    </aside>
  );
}

function EmptyState() {
  return (
    <section style={{ padding: 24, border: "1px solid #ddd", borderRadius: 8, background: "#fff" }}>
      <h2 style={{ marginTop: 0, fontSize: 18 }}>No pages match the current filters</h2>
      <p style={{ color: "#555", marginBottom: 0 }}>Collect events, import a Screaming Frog CSV, or broaden the filters.</p>
    </section>
  );
}

function Metric({ label, value, compact = false }: { label: string; value: string | number; compact?: boolean }) {
  return (
    <div style={{ border: "1px solid #ddd", borderRadius: 8, padding: compact ? 10 : 16, background: "#fff" }}>
      <div style={{ color: "#666", fontSize: 12 }}>{label}</div>
      <div style={{ fontSize: compact ? 20 : 30, fontWeight: 700 }}>{value}</div>
    </div>
  );
}

function Label({ text, children }: { text: string; children: ReactNode }) {
  return (
    <label style={{ display: "grid", gap: 4, color: "#555", fontSize: 12 }}>
      {text}
      {children}
    </label>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <dt style={{ color: "#666", fontSize: 12 }}>{label}</dt>
      <dd style={{ margin: 0, fontWeight: 700 }}>{value}</dd>
    </div>
  );
}

function Th({ children }: { children: ReactNode }) {
  return <th style={{ borderBottom: "1px solid #ccc", padding: 10, textAlign: "left" }}>{children}</th>;
}

function SortTh({
  label,
  sortKey,
  params
}: {
  label: string;
  sortKey: SortKey;
  params: {
    from: string;
    to: string;
    q: string;
    kind: RecommendationKind | "ALL";
    sort: SortKey;
    order: "asc" | "desc";
  };
}) {
  const nextOrder = params.sort === sortKey && params.order === "desc" ? "asc" : "desc";
  const marker = params.sort === sortKey ? (params.order === "desc" ? " down" : " up") : "";
  return (
    <Th>
      <Link href={`/site-prune?${toQuery({ ...params, sort: sortKey, order: nextOrder })}`} style={{ color: "#111" }}>
        {label}
        {marker}
      </Link>
    </Th>
  );
}

function Td({ children }: { children: ReactNode }) {
  return <td style={{ borderBottom: "1px solid #eee", padding: 10, verticalAlign: "top" }}>{children}</td>;
}

function readParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function normalizeKind(value: string): RecommendationKind | "ALL" {
  return kinds.includes(value as RecommendationKind | "ALL") ? (value as RecommendationKind | "ALL") : "ALL";
}

type SortKey = "path" | "score" | "kind" | "pv" | "scroll" | "cta" | "inlinks";

function normalizeSort(value: string): SortKey {
  const keys: SortKey[] = ["path", "score", "kind", "pv", "scroll", "cta", "inlinks"];
  return keys.includes(value as SortKey) ? (value as SortKey) : "score";
}

function sortRows(rows: PageRecommendation[], sort: SortKey, order: "asc" | "desc"): PageRecommendation[] {
  const direction = order === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const result = compareValue(sortValue(a, sort), sortValue(b, sort));
    return result * direction || a.path.localeCompare(b.path);
  });
}

function sortValue(row: PageRecommendation, sort: SortKey): string | number {
  if (sort === "path") return row.path;
  if (sort === "kind") return row.kind;
  if (sort === "pv") return row.metrics.pvRatio;
  if (sort === "scroll") return row.metrics.avgScroll;
  if (sort === "cta") return row.metrics.ctaRatio;
  if (sort === "inlinks") return row.crawl?.inlinks ?? -1;
  return row.score;
}

function compareValue(a: string | number, b: string | number): number {
  if (typeof a === "string" || typeof b === "string") return String(a).localeCompare(String(b));
  return a - b;
}

function formatPercent(value: number): string {
  return `${Math.round(value * 1000) / 10}%`;
}

function toQuery(values: Record<string, string>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value) params.set(key, value);
  }
  return params.toString();
}

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "8px 10px",
  border: "1px solid #ccc",
  borderRadius: 6,
  background: "#fff"
} as const;

const buttonStyle = {
  padding: "9px 12px",
  border: "1px solid #222",
  borderRadius: 6,
  background: "#222",
  color: "#fff",
  cursor: "pointer"
} as const;
