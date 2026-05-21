import Link from "next/link";

export default function HomePage() {
  return (
    <main style={{ maxWidth: 840, margin: "0 auto", padding: 32, fontFamily: "system-ui, sans-serif" }}>
      <h1 style={{ fontSize: 30, marginBottom: 12 }}>SitePrune Example Content</h1>
      <p style={{ lineHeight: 1.7 }}>Browse the sample articles to generate realistic SitePrune events.</p>
      <ul style={{ lineHeight: 1.9 }}>
        <li>
          <Link href="/blog/react-seo">React SEO Cleanup Checklist</Link>
        </li>
        <li>
          <Link href="/blog/old-affiliate-post">Old Affiliate Post Example</Link>
        </li>
        <li>
          <Link href="/blog/internal-linking">Internal Linking Basics</Link>
        </li>
      </ul>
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
