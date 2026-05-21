"use client";

import { useState } from "react";
import { useSitePrune } from "../site-prune/tracker-provider";

export function DownloadButton({ label, eventName }: { label: string; eventName: string }) {
  const { trackEvent } = useSitePrune();
  const [done, setDone] = useState(false);

  return (
    <button
      type="button"
      onClick={() => {
        trackEvent(eventName, { source: "example_site" });
        setDone(true);
      }}
      style={{ padding: "9px 12px", border: "1px solid #222", background: "#222", color: "#fff", cursor: "pointer" }}
    >
      {done ? "Tracked" : label}
    </button>
  );
}
