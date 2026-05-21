import Link from "next/link";

export default function OldAffiliatePostPage() {
  return (
    <main style={{ maxWidth: 760, margin: "0 auto", padding: 32, fontFamily: "system-ui, sans-serif", lineHeight: 1.7 }}>
      <Link href="/">Home</Link>
      <h1 style={{ fontSize: 34, lineHeight: 1.15 }}>Old Affiliate Post Example</h1>
      <p>
        This page represents an older article that might become a prune, merge, or improve candidate when traffic,
        scroll depth, CTA activity, and crawl data are weak.
      </p>
      <p>
        It links back to <Link href="/blog/react-seo">React SEO Cleanup Checklist</Link> so the tracker can capture
        internal navigation.
      </p>
      <p>
        The CTA below uses `data-site-prune-cta`, so the tracker records a `cta_click` without custom code.
      </p>
      <button data-site-prune-cta="affiliate_offer_click" style={{ padding: "9px 12px", cursor: "pointer" }}>
        View offer
      </button>
    </main>
  );
}
