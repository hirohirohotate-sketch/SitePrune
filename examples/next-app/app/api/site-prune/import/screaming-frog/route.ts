import { parseScreamingFrogCsvWithReport } from "site-prune";
import { sitePruneAdapter } from "../../../../../lib/site-prune";

export async function POST(request: Request) {
  const csv = await request.text();
  const { pages, report } = parseScreamingFrogCsvWithReport(csv);
  await sitePruneAdapter.upsertCrawlPages(pages);

  return Response.json({
    ok: true,
    imported: pages.length,
    report
  });
}
