import { createSitePruneRouteHandler, isBotRequest } from "site-prune/next";
import { exampleRateLimit } from "../../../lib/rate-limit";
import { sitePruneAdapter } from "../../../lib/site-prune";

export const POST = createSitePruneRouteHandler({
  adapter: sitePruneAdapter,
  isBot: isBotRequest,
  rateLimit: exampleRateLimit
});
