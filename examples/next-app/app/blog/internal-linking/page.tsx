import Link from "next/link";

export default function InternalLinkingPage() {
  return (
    <main style={{ maxWidth: 760, margin: "0 auto", padding: 32, fontFamily: "system-ui, sans-serif", lineHeight: 1.7 }}>
      <Link href="/">Home</Link>
      <h1 style={{ fontSize: 34, lineHeight: 1.15 }}>Internal Linking Basics</h1>
      <p>
        SitePrune uses internal click activity and crawler inlink data to find pages that may need stronger internal
        links.
      </p>
      <p>
        Move between <Link href="/blog/react-seo">React SEO Cleanup Checklist</Link> and{" "}
        <Link href="/blog/old-affiliate-post">Old Affiliate Post Example</Link> to generate realistic internal click
        events.
      </p>
      <p>
        Export a crawl from{" "}
        <a href="https://www.screamingfrog.co.uk/seo-spider/" target="_blank" rel="noreferrer">
          Screaming Frog SEO Spider
        </a>{" "}
        and import it in the dashboard to combine crawl and event signals.
      </p>
    </main>
  );
}
