import { MetadataRoute } from "next";

// AI-TRAININGSCRAWLERS — schrapen je content puur om AI-modellen mee te trainen.
// Deze blokkeren we volledig. LET OP: Googlebot en Bingbot staan hier bewust NIET
// bij, dus zoekmachines blijven je site gewoon indexeren (ranking veilig).
//
// Bewust NIET geblokkeerd (zodat talktobenji als bron genoemd kan worden in
// live AI-antwoorden = gratis bereik): ChatGPT-User, OAI-SearchBot, PerplexityBot,
// Claude-Web en meta-externalagent. Wil je je content tóch volledig afschermen,
// zet die hieronder bij (maar dan verdwijn je uit AI-antwoorden).
const aiTrainingBots = [
  "GPTBot", // OpenAI (ChatGPT-training)
  "Google-Extended", // Google AI-training — NIET Googlebot, zoeken blijft werken
  "Applebot-Extended", // Apple AI-training — NIET Applebot, Siri/zoeken blijft werken
  "CCBot", // Common Crawl — voedt heel veel AI-modellen
  "ClaudeBot", // Anthropic (trainings-crawler)
  "anthropic-ai", // Anthropic (oudere trainings-naam)
  "cohere-ai", // Cohere
  "Bytespider", // ByteDance / TikTok (berucht agressief)
  "FacebookBot", // Meta (crawler)
  "Amazonbot", // Amazon (deels AI-gebruik)
  "Diffbot", // scraping voor datasets
  "Omgilibot", // Webz.io — verkoopt scraped data door
  "ImagesiftBot", // Hive — beeld-scraping voor AI
];

// BEKENDE AGRESSIEVE / ONGEWENSTE SCRAPER- EN SEO-BOTS die wél naar robots.txt
// luisteren. Vreten crawl-budget en bandbreedte zonder jou iets op te leveren.
const badBots = [
  "AhrefsBot", // SEO-backlinktool (gebruik jij niet)
  "SemrushBot", // SEO-tool
  "MJ12bot", // Majestic — gedistribueerde scraper
  "DotBot", // Moz
  "DataForSeoBot", // SEO-datascraper
  "BLEXBot", // webmeeting/scraper
  "PetalBot", // Huawei
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // Alle overige bots (incl. Googlebot & Bingbot): welkom, behalve privé-paden.
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/api/",
          "/_next/",
          "/account",
          "/registreren",
          "/inloggen",
        ],
      },
      // AI-trainingscrawlers: volledig geweerd.
      {
        userAgent: aiTrainingBots,
        disallow: "/",
      },
      // Bekende ongewenste scraper-/SEO-bots: volledig geweerd.
      {
        userAgent: badBots,
        disallow: "/",
      },
    ],
    sitemap: "https://www.talktobenji.com/sitemap.xml",
  };
}
