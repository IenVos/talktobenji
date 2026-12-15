/**
 * BOT-HERKENNING voor website-analytics.
 *
 * Eén gedeelde bron van waarheid om een paginabezoek als "bot" te herkennen.
 * Gebruikt door:
 *   - trackPageView  → stempelt bekende bots meteen bij het wegschrijven (vooruit).
 *   - classificeerBots → labelt bestaande bezoeken achteraf (terug, vanaf ~28 nov).
 *
 * Belangrijk: dit LABELT alleen (isBot op pageViews), het verwijdert niets.
 * Zoekmachine-crawlers (Googlebot/Bingbot) worden hier bewust óók als bot geteld:
 * we verwelkomen ze voor SEO, maar het zijn geen echte bezoekers en horen dus niet
 * in je menselijke bezoekcijfers thuis. De robots.txt-keuzes staan los hiervan.
 */

/**
 * Herkenbare bot-/crawler-/scraper-user-agents.
 * - Expliciete namen (gelijk aan app/robots.ts, plus zoekmachines en tooling).
 * - Generieke signalen die vrijwel altijd op geautomatiseerd verkeer wijzen.
 * Hoofdletterongevoelig toegepast.
 */
const BOT_UA_PATRONEN: RegExp[] = [
  // Generieke signalen
  /bot\b/i,
  /\bbot/i,
  /crawl/i,
  /spider/i,
  /scraper/i,
  /headless/i,
  /phantomjs/i,
  /puppeteer/i,
  /playwright/i,
  /python-requests/i,
  /\bpython\//i,
  /\bcurl\//i,
  /\bwget\b/i,
  /\bscrapy\b/i,
  /\bgo-http-client\b/i,
  /\bokhttp\b/i,
  /\bhttpclient\b/i,
  /\baxios\b/i,
  /\bnode-fetch\b/i,
  /\blibwww\b/i,
  /\bapache-httpclient\b/i,
  /\bjava\//i,
  /\bdart\b/i,
  /facebookexternalhit/i,
  /\bpreview\b/i,
  /\bmonitor/i,
  /uptime/i,
  /pingdom/i,
  /statuscake/i,
  /\bheadlesschrome\b/i,
  // Zoekmachines (geen echte bezoekers)
  /googlebot/i,
  /bingbot/i,
  /bingpreview/i,
  /yandex/i,
  /baiduspider/i,
  /duckduckbot/i,
  /slurp/i, // Yahoo
  /sogou/i,
  /applebot/i,
  // AI-crawlers (gelijk aan robots.ts)
  /gptbot/i,
  /oai-searchbot/i,
  /chatgpt-user/i,
  /ccbot/i,
  /claude(bot|-web)/i,
  /anthropic-ai/i,
  /perplexitybot/i,
  /cohere-ai/i,
  /bytespider/i,
  /amazonbot/i,
  /diffbot/i,
  /omgilibot/i,
  /imagesiftbot/i,
  /google-extended/i,
  /meta-externalagent/i,
  // SEO-/scraper-tools (gelijk aan robots.ts)
  /ahrefsbot/i,
  /semrushbot/i,
  /mj12bot/i,
  /dotbot/i,
  /dataforseobot/i,
  /blexbot/i,
  /petalbot/i,
];

/** True als de user-agent (vrijwel) zeker een bot/crawler/scraper is. */
export function isBotUserAgent(userAgent?: string | null): boolean {
  if (!userAgent) return false;
  const ua = userAgent.trim();
  if (!ua) return false;
  return BOT_UA_PATRONEN.some((re) => re.test(ua));
}
