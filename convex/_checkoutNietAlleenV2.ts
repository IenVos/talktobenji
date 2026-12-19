/**
 * Eenmalige helper: zet de laatste checkout-teksten voor /betalen/niet-alleen.
 * - knoplabel met prijs
 * - geruststellende quote boven de knop (plain; styling zit in de pagina)
 * - Sandra-ervaring als review (toont onder het formulier, met naam)
 * Idempotent; na uitvoeren weer verwijderen.
 */
import { internalMutation } from "./_generated/server";

export const apply = internalMutation({
  args: {},
  handler: async (ctx) => {
    const prod = await ctx.db
      .query("checkoutProducts")
      .withIndex("by_slug", (q) => q.eq("slug", "niet-alleen"))
      .first();
    if (!prod) throw new Error('Product "niet-alleen" niet gevonden.');

    await ctx.db.patch(prod._id, {
      buttonText: "Begin met Niet Alleen · €49",
      quoteText: "Vanaf nu sta je er niet meer alleen voor",
      reviews: [
        {
          author: "Sandra",
          text: "Ik dacht dat ik het wel alleen kon. Maar elke keer gaf dat ene moment me het gevoel dat er iemand aan me dacht, en dat was genoeg.",
        },
      ],
    });

    return { buttonText: "Begin met Niet Alleen · €49", quoteGezet: true, reviews: 1 };
  },
});
