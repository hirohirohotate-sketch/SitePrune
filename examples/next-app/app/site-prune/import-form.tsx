"use client";

import { useState } from "react";

export function ScreamingFrogImportForm() {
  const [status, setStatus] = useState("No file imported");
  const [busy, setBusy] = useState(false);

  async function submit(formData: FormData) {
    const file = formData.get("csv");
    if (!(file instanceof File)) {
      setStatus("Choose a CSV file first");
      return;
    }

    setBusy(true);
    setStatus("Importing CSV");
    const response = await fetch("/api/site-prune/import/screaming-frog", {
      method: "POST",
      headers: { "content-type": "text/csv" },
      body: await file.text()
    });
    const result = (await response.json()) as { imported?: number; error?: string };
    setBusy(false);
    setStatus(response.ok ? `Imported ${result.imported ?? 0} pages` : result.error ?? "Import failed");
  }

  return (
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
  );
}
