import { internalMutation } from "./_generated/server";

/**
 * EENMALIGE helper: zet de crisis-/113-zin terug in FAQ "Is dit therapie?"
 * (gebruiker wil die wél in de FAQ, niet in de footer).
 * Draai: npx convex run _lpVerliesHuisdier4:apply --prod ; daarna verwijderen.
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
    const faq = blocks.find((b) => b.type === "faq");
    let done = "FAQ 'Is dit therapie?' niet gevonden";
    for (const it of faq?.items || []) {
      if (/is dit therapie/i.test(it.vraag || "")) {
        it.antwoord = `Nee. Niet Alleen is een rustige plek om stil te staan bij je verlies, op jouw manier. Het vervangt geen professionele hulp. Merk je dat het verdriet te zwaar wordt, praat dan met je huisarts. Denk je aan zelfmoord, bel dan 113 Zelfmoordpreventie: 113 of gratis 0800-0113, dag en nacht. In België: Zelfmoordlijn 1813.`;
        done = "crisis-zin teruggezet in FAQ 'Is dit therapie?'";
      }
    }

    await ctx.db.patch(rec._id, { blocksJson: JSON.stringify(blocks), updatedAt: Date.now() });
    return [done];
  },
});
