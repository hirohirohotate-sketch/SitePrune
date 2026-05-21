import { normalizePath } from "../path.js";
import {
  SITE_PRUNE_CRAWL_SCHEMA_VERSION,
  type CrawlPage,
  type CrawlPageInput,
  type ScreamingFrogRow
} from "../types.js";

export function fromScreamingFrogRows(rows: ScreamingFrogRow[]): CrawlPage[] {
  return rows.map((row) =>
    normalizeCrawlPage({
      url: readString(row, "Address", "URL"),
      statusCode: readNumber(row, "Status Code", "Status"),
      indexability: readString(row, "Indexability"),
      title: readString(row, "Title 1", "Title"),
      h1: readString(row, "H1-1", "H1"),
      wordCount: readNumber(row, "Word Count"),
      inlinks: readNumber(row, "Unique Inlinks", "Inlinks"),
      outlinks: readNumber(row, "Unique Outlinks", "Outlinks"),
      canonical: readString(row, "Canonical Link Element 1", "Canonical"),
      lastModified: readString(row, "Last Modified"),
      metadata: {
        contentType: readString(row, "Content Type"),
        status: readString(row, "Status"),
        rawSource: "screaming-frog"
      }
    })
  );
}

export function parseScreamingFrogCsv(csv: string): CrawlPage[] {
  const [headerRow, ...bodyRows] = parseCsv(csv);
  if (!headerRow || headerRow.length === 0) return [];

  return fromScreamingFrogRows(
    bodyRows
      .filter((row) => row.some((cell) => cell.trim() !== ""))
      .map((row) =>
        Object.fromEntries(headerRow.map((header, index) => [header, row[index] ?? ""])) as ScreamingFrogRow
      )
  );
}

export function normalizeCrawlPage(input: CrawlPageInput): CrawlPage {
  const url = input.url ?? null;
  const path = normalizePath(input.path ?? url);

  return {
    schemaVersion: SITE_PRUNE_CRAWL_SCHEMA_VERSION,
    path,
    url,
    statusCode: finiteNumberOrNull(input.statusCode),
    indexability: emptyToNull(input.indexability),
    title: emptyToNull(input.title),
    h1: emptyToNull(input.h1),
    wordCount: finiteNumberOrNull(input.wordCount),
    inlinks: finiteNumberOrNull(input.inlinks),
    outlinks: finiteNumberOrNull(input.outlinks),
    canonical: input.canonical ? normalizePath(input.canonical) : null,
    lastModified: emptyToNull(input.lastModified),
    metadata: input.metadata ?? {}
  };
}

function readString(row: ScreamingFrogRow, ...keys: string[]): string | null {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return null;
}

function readNumber(row: ScreamingFrogRow, ...keys: string[]): number | null {
  const value = readString(row, ...keys);
  if (!value) return null;
  const parsed = Number(value.replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : null;
}

function emptyToNull(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function finiteNumberOrNull(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function parseCsv(csv: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let index = 0; index < csv.length; index += 1) {
    const char = csv[index];
    const next = csv[index + 1];

    if (char === "\"" && inQuotes && next === "\"") {
      cell += "\"";
      index += 1;
      continue;
    }

    if (char === "\"") {
      inQuotes = !inQuotes;
      continue;
    }

    if (char === "," && !inQuotes) {
      row.push(cell);
      cell = "";
      continue;
    }

    if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") index += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      continue;
    }

    cell += char;
  }

  row.push(cell);
  rows.push(row);
  return rows;
}
