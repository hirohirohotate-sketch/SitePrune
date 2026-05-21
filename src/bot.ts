const botUserAgentPattern =
  /bot|crawler|spider|crawling|ahrefs|bingpreview|chrome-lighthouse|facebookexternalhit|google-inspectiontool|googleother|headlesschrome|ia_archiver|linkedinbot|pagespeed|pingdom|preview|semrush|slurp|twitterbot|yandex/i;

export function isBotUserAgent(userAgent: string | null | undefined): boolean {
  if (!userAgent) return false;
  return botUserAgentPattern.test(userAgent);
}

export function isBotRequest(request: Pick<Request, "headers">): boolean {
  return isBotUserAgent(request.headers.get("user-agent"));
}
