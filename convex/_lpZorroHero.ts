/**
 * Eenmalige helper voor /lp/verlies-huisdier:
 * - verwijdert de dubbele hero-alinea ("En misschien voelt het alsof je dit
 *   niet 'groot genoeg' mag maken…") zodat de knop eerder komt
 * - zet de Zorro-foto naar de scherpe, grote versie (/images/lp/zorro.jpg)
 * Idempotent; na uitvoeren weer verwijderen.
 */
import { internalMutation } from "./_generated/server";

export const apply = internalMutation({
  args: {},
  handler: async (ctx) => {
    const page = await ctx.db
      .query("blokPaginas")
      .withIndex("by_slug", (q) => q.eq("slug", "verlies-huisdier"))
      .first();
    if (!page) throw new Error('Pagina "verlies-huisdier" niet gevonden.');

    const blocks = JSON.parse(page.blocksJson);
    let removedHeroParas = 0;
    let fotoGezet = false;

    for (const b of blocks) {
      if (b.type === "hero" && Array.isArray(b.body)) {
        const voor = b.body.length;
        b.body = b.body.filter(
          (p: any) => !String(p?.tekst || "").startsWith("En misschien voelt het alsof je dit niet"),
        );
        removedHeroParas = voor - b.body.length;
      }
      if (b.type === "ien") {
        b.foto = "/images/lp/zorro.jpg";
        fotoGezet = true;
      }
    }

    await ctx.db.patch(page._id, { blocksJson: JSON.stringify(blocks) });
    return { removedHeroParas, fotoGezet };
  },
});
