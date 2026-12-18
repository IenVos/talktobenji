import { internalMutation } from "./_generated/server";

/**
 * EENMALIGE helper voor /lp/verlies-huisdier:
 * - crisis-/113-zin terug in FAQ "Is dit therapie?" (wel FAQ, niet footer)
 * - review-foto's bij Annelies (1) en Sandra (3)
 * Draai: npx convex run _lpVerliesHuisdier5:apply --prod ; daarna verwijderen.
 */
export const apply = internalMutation({
  args: {},
  handler: async (ctx) => {
    const rec = await ctx.db
      .query("blokPaginas")
      .withIndex("by_slug", (q) => q.eq("slug", "verlies-huisdier"))
      .unique();
    if (!rec) throw new Error("blokPagina 'verlies-huisdier' niet gevonden");

    const blocks: any[] = JSON.parse(rec.blocksJson);
    const log: string[] = [];

    // ── FAQ: crisis-zin terug in "Is dit therapie?" ──
    const faq = blocks.find((b) => b.type === "faq");
    for (const it of faq?.items || []) {
      if (/is dit therapie/i.test(it.vraag || "")) {
        it.antwoord = `Nee. Niet Alleen is een rustige plek om stil te staan bij je verlies, op jouw manier. Het vervangt geen professionele hulp. Merk je dat het verdriet te zwaar wordt, praat dan met je huisarts. Denk je aan zelfmoord, bel dan 113 Zelfmoordpreventie: 113 of gratis 0800-0113, dag en nacht. In België: Zelfmoordlijn 1813.`;
        log.push("crisis-zin teruggezet in FAQ 'Is dit therapie?'");
      }
    }

    // ── Ervaringen: foto bij Annelies en Sandra ──
    const erv = blocks.find((b) => b.type === "ervaringen");
    for (const q of erv?.quotes || []) {
      const bron = (q.bron || "").toLowerCase();
      if (bron.startsWith("annelies")) { q.img = `/images/lp/review-annelies.jpg`; log.push("foto bij Annelies"); }
      if (bron.startsWith("sandra")) { q.img = `/images/lp/review-sandra.jpg`; log.push("foto bij Sandra"); }
    }

    await ctx.db.patch(rec._id, { blocksJson: JSON.stringify(blocks), updatedAt: Date.now() });
    return log;
  },
});
