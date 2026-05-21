"use client";

import { useState } from "react";

interface ImportReport {
  totalRows: number;
  importedRows: number;
  skippedRows: number;
  missingColumns: string[];
  duplicatePaths: string[];
  warnings: Array<{
    code: string;
    message: string;
    rowNumber?: number;
    path?: string;
  }>;
}

export function ScreamingFrogImportForm() {
  const [status, setStatus] = useState("No file imported");
  const [report, setReport] = useState<ImportReport | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(formData: FormData) {
    const file = formData.get("csv");
    if (!(file instanceof File)) {
      setStatus("Choose a CSV file first");
      setReport(null);
      return;
    }

    setBusy(true);
    setStatus("Importing CSV");
    setReport(null);
    const response = await fetch("/api/site-prune/import/screaming-frog", {
      method: "POST",
      headers: { "content-type": "text/csv" },
      body: await file.text()
    });
    const result = (await response.json()) as { imported?: number; error?: string; report?: ImportReport };
    setBusy(false);
    setStatus(response.ok ? `Imported ${result.imported ?? 0} pages` : result.error ?? "Import failed");
    setReport(response.ok ? result.report ?? null : null);
  }

  return (
    <div style={{ display: "grid", gap: 10 }}>
      <form action={submit} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <input name="csv" type="file" accept=".csv,text/csv" />
        <button
          type="submit"
          disabled={busy}
          style={{ padding: "8px 12px", border: "1px solid #222", background: "#222", color: "#fff", cursor: "pointer" }}
        >
          Import CSV
        </button>
        <span style={{ color: "#555", fontSize: 13 }}>{status}</span>
      </form>
      {report ? <ReportSummary report={report} /> : null}
    </div>
  );
}

function ReportSummary({ report }: { report: ImportReport }) {
  const warnings = report.warnings.slice(0, 4);

  return (
    <div style={{ display: "grid", gap: 6, color: "#444", fontSize: 13 }}>
      <div>
        Rows: {report.totalRows} · Imported: {report.importedRows} · Skipped: {report.skippedRows}
      </div>
      {report.missingColumns.length > 0 ? <div>Missing columns: {report.missingColumns.join(", ")}</div> : null}
      {report.duplicatePaths.length > 0 ? <div>Duplicate paths: {report.duplicatePaths.join(", ")}</div> : null}
      {warnings.length > 0 ? (
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          {warnings.map((warning, index) => (
            <li key={`${warning.code}-${warning.rowNumber ?? index}`}>
              {warning.rowNumber ? `Row ${warning.rowNumber}: ` : ""}
              {warning.message}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
