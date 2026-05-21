import { createSitePruneRouteHandler, isBotRequest } from "site-prune/next";
import { sitePruneAdapter } from "../../../lib/site-prune";

export const POST = createSitePruneRouteHandler({
  adapter: sitePruneAdapter,
  isBot: isBotRequest
});
