/**
 * Eenmalig: klein rond Ien-portret naast de eerste alinea van "Over Ien" op
 * /lp/verlies-persoon. Met read-after-write-controle. Na uitvoeren verwijderen.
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
    for (const b of blocks) {
      if (b.type === "ien") b.avatar = "/images/lp/ien-portret.png";
    }
    await ctx.db.patch(page._id, { blocksJson: JSON.stringify(blocks), updatedAt: Date.now() });

    // read-after-write
    const na = await ctx.db.get(page._id);
    const ien = JSON.parse(na!.blocksJson).find((b: any) => b.type === "ien");
    return { avatarInDb: ien?.avatar ?? null };
  },
});
