// Eenmalige fix: corrigeer kapotte interne link-slugs in blogPosts.internalLinks.
// Kapotte slugs verwijzen naar niet-bestaande artikelen, waardoor het "Lees ook"-
// blok onterecht "Komt binnenkort" toont. Na uitvoeren weer uit de codebase halen.
import { internalMutation } from "./_generated/server";

const REMAP: Record<string, string> = {
  "leegte-na-overlijden-hond": "huis-leeg-overlijden-hond-leegte",
  "verdriet-na-miskraam": "rouw-na-miskraam-stil-verlies-verwerken",
  "hoe-lang-duurt-liefdesverdriet": "hoe-lang-duurt-liefdesverdriet-zonder-vaste-tijdlijn",
  "rouwen-om-iemand-die-nog-leeft-levend-verlies": "levend-verlies",
};
// Geen blogartikel -> hoort niet als "Lees ook"-kaart.
const REMOVE = new Set<string>(["talk-to-people"]);

function norm(s: string): string {
  return (s || "").replace(/^\/?(?:blog\/)?/, "");
}

export const apply = internalMutation({
  args: {},
  handler: async (ctx) => {
    const report: string[] = [];
    const posts = await ctx.db.query("blogPosts").collect();
    for (const p of posts) {
      const links = (p.internalLinks ?? []) as { label: string; slug: string }[];
      if (!links.length) continue;
      let changed = false;
      const next: { label: string; slug: string }[] = [];
      for (const l of links) {
        const key = norm(l.slug ?? "");
        if (REMOVE.has(key)) {
          changed = true;
          report.push(`${p.slug}: link '${key}' verwijderd (geen blogartikel)`);
          continue;
        }
        if (key in REMAP) {
          const target = REMAP[key];
          if (target === p.slug) {
            changed = true;
            report.push(`${p.slug}: zelf-link '${key}' verwijderd`);
            continue;
          }
          next.push({ label: l.label, slug: target });
          changed = true;
          report.push(`${p.slug}: '${key}' -> '${target}'`);
        } else {
          next.push(l);
        }
      }
      if (changed) {
        await ctx.db.patch(p._id, { internalLinks: next, updatedAt: Date.now() });
      }
    }
    if (!report.length) report.push("geen wijzigingen");
    return report;
  },
});
