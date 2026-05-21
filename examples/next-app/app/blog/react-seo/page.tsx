import Link from "next/link";
import { DownloadButton } from "../../components/download-button";

export default function ReactSeoPage() {
  return (
    <Article title="React SEO Cleanup Checklist">
      <p>
        This sample article shows ordinary content tracking: page views, active time, scroll depth, internal links,
        outbound links, CTA clicks, and a custom event.
      </p>
      <p>
        Link to another article like <Link href="/blog/internal-linking">internal linking basics</Link> to record an
        automatic `internal_click` event.
      </p>
      <p>
        Link to{" "}
        <a href="https://search.google.com/search-console/about" target="_blank" rel="noreferrer">
          Google Search Console
        </a>{" "}
        to record an automatic `outbound_click` event.
      </p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 20 }}>
        <button data-site-prune-cta="newsletter_signup" style={buttonStyle}>
          Join newsletter
        </button>
        <DownloadButton label="Download checklist" eventName="lead_magnet_download" />
      </div>
    </Article>
  );
}

function Article({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main style={{ maxWidth: 760, margin: "0 auto", padding: 32, fontFamily: "system-ui, sans-serif", lineHeight: 1.7 }}>
      <Link href="/">Home</Link>
      <h1 style={{ fontSize: 34, lineHeight: 1.15 }}>{title}</h1>
      {children}
      <p>
        <Link href="/site-prune">Open SitePrune dashboard</Link>
      </p>
    </main>
  );
}

const buttonStyle = {
  padding: "9px 12px",
  border: "1px solid #222",
  background: "#fff",
  color: "#222",
  cursor: "pointer"
} as const;
