/**
 * Eenmalig: supermarkt-telefoonfoto terugzetten op het herkenning-blok van
 * /lp/relatie-voorbij, ZONDER andere blokken te raken (ervaringen/Myrene blijft).
 * Read-modify-write. Na uitvoeren verwijderen.
 */
import { internalMutation } from "./_generated/server";

export const apply = internalMutation({
  args: {},
  handler: async (ctx) => {
    const page = await ctx.db
      .query("blokPaginas")
      .withIndex("by_slug", (q) => q.eq("slug", "relatie-voorbij"))
      .first();
    if (!page) throw new Error("relatie-voorbij niet gevonden.");
    const blocks = JSON.parse(page.blocksJson);
    for (const b of blocks) {
      if (b.type === "herkenning") b.afbeelding = "/images/lp/op-deze-dag-supermarkt.jpg";
    }
    await ctx.db.patch(page._id, { blocksJson: JSON.stringify(blocks), updatedAt: Date.now() });

    const na = await ctx.db.get(page._id);
    const parsed = JSON.parse(na!.blocksJson);
    const h = parsed.find((b: any) => b.type === "herkenning");
    return {
      afbeeldingInDb: h?.afbeelding ?? null,
      blokken: parsed.map((b: any) => b.type),
      ervaringBehouden: parsed.some((b: any) => b.type === "ervaringen"),
    };
  },
});
