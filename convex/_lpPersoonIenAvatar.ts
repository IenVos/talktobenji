/**
 * Eenmalig: zet een klein rond portret van Ien naast de eerste alinea van het
 * "Over Ien"-blok op /lp/verlies-persoon. Idempotent; na uitvoeren verwijderen.
 */
import { internalMutation } from "./_generated/server";

export const apply = internalMutation({
  args: {},
  handler: async (ctx) => {
    const page = await ctx.db
      .query("blokPaginas")
      .withIndex("by_slug", (q) => q.eq("slug", "verlies-persoon"))
      .first();
    if (!page) throw new Error("verlies-persoon niet gevonden.");
    const blocks = JSON.parse(page.blocksJson);
    let gezet = false;
    for (const b of blocks) {
      if (b.type === "ien") {
        b.avatar = "/images/lp/ien-portret.png";
        gezet = true;
      }
    }
    await ctx.db.patch(page._id, { blocksJson: JSON.stringify(blocks), updatedAt: Date.now() });
    return { avatarGezet: gezet };
  },
});
