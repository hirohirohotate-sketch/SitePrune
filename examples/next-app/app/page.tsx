import Link from "next/link";

export default function HomePage() {
  return (
    <main style={{ maxWidth: 840, margin: "0 auto", padding: 32, fontFamily: "system-ui, sans-serif" }}>
      <h1 style={{ fontSize: 30, marginBottom: 12 }}>SitePrune Example Content</h1>
      <p style={{ lineHeight: 1.7 }}>
        This page exists so the tracker can collect page views, active time, scroll depth, internal clicks, outbound
        clicks, and CTA clicks in a normal Next.js app.
      </p>
      <p style={{ lineHeight: 1.7 }}>
        Open the dashboard after browsing this page for a bit. In memory mode, data resets when the dev server restarts.
      </p>
      <div style={{ display: "flex", gap: 12, marginTop: 24 }}>
        <Link href="/site-prune">Open dashboard</Link>
        <a href="https://www.screamingfrog.co.uk/seo-spider/" target="_blank" rel="noreferrer">
          Screaming Frog
        </a>
        <button data-site-prune-cta="demo_signup" style={{ padding: "8px 12px", cursor: "pointer" }}>
          Demo CTA
        </button>
      </div>
    </main>
  );
}
