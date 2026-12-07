/**
 * Checkout producten — beheerbaar via admin, publiek via /betalen/[slug]
 */
import { v } from "convex/values";
import { mutation, query, internalMutation, type QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { checkAdmin } from "./adminAuth";
import { rustigeContentValidator } from "./checkoutValidators";

/** Haal alle checkout producten op (admin only). */
export const list = query({
  args: { adminToken: v.string() },
  handler: async (ctx, args) => {
    await checkAdmin(ctx, args.adminToken);
    const products = await ctx.db.query("checkoutProducts").collect();
    return await Promise.all(
      products.map(async (product) => {
        let imageUrl: string | null = null;
        try {
          if (product.imageStorageId) imageUrl = await ctx.storage.getUrl(product.imageStorageId);
        } catch { /* negeer */ }
        const extraTextBlocks = product.extraTextBlocks
          ? await Promise.all(product.extraTextBlocks.map(async (block) => {
              let blockImageUrl: string | null = null;
              try {
                if (block.imageStorageId) blockImageUrl = await ctx.storage.getUrl(block.imageStorageId);
              } catch { /* negeer */ }
              return { ...block, imageUrl: blockImageUrl };
            }))
          : undefined;
        const reviews = product.reviews
          ? await Promise.all(product.reviews.map(async (review) => {
              let reviewImageUrl: string | null = null;
              try {
                if (review.imageStorageId) reviewImageUrl = await ctx.storage.getUrl(review.imageStorageId);
              } catch { /* negeer */ }
              return { ...review, imageUrl: reviewImageUrl };
            }))
          : undefined;
        return { ...product, imageUrl, extraTextBlocks, reviews };
      })
    );
  },
});

/** Los alle afbeeldings-URL's van een product op (gedeeld door live + preview). */
async function resolveProduct(ctx: QueryCtx, product: Doc<"checkoutProducts">) {
  let imageUrl: string | null = null;
  try {
    if (product.imageStorageId) imageUrl = await ctx.storage.getUrl(product.imageStorageId);
  } catch { /* negeer */ }
  const extraTextBlocks = product.extraTextBlocks
    ? await Promise.all(product.extraTextBlocks.map(async (block) => {
        let blockImageUrl: string | null = null;
        try {
          if (block.imageStorageId) blockImageUrl = await ctx.storage.getUrl(block.imageStorageId);
        } catch { /* negeer */ }
        return { ...block, imageUrl: blockImageUrl };
      }))
    : undefined;
  const reviews = product.reviews
    ? await Promise.all(product.reviews.map(async (review) => {
        let reviewImageUrl: string | null = null;
        try {
          if (review.imageStorageId) reviewImageUrl = await ctx.storage.getUrl(review.imageStorageId);
        } catch { /* negeer */ }
        return { ...review, imageUrl: reviewImageUrl };
      }))
    : undefined;
  // Rustige layout: voeg per sectie met een afbeelding de publieke URL toe.
  const resolveUrl = async (storageId?: string): Promise<string | null> => {
    if (!storageId) return null;
    try { return await ctx.storage.getUrl(storageId as any); } catch { return null; }
  };
  let rustigeContent = product.rustigeContent as any;
  if (rustigeContent) {
    const rc = rustigeContent;
    rustigeContent = {
      ...rc,
      hero: rc.hero ? { ...rc.hero, imageUrl: await resolveUrl(rc.hero.imageStorageId) } : undefined,
      watJeKrijgt: rc.watJeKrijgt ? { ...rc.watJeKrijgt, imageUrl: await resolveUrl(rc.watJeKrijgt.imageStorageId) } : undefined,
      herkenning: rc.herkenning ? { ...rc.herkenning, imageUrl: await resolveUrl(rc.herkenning.imageStorageId) } : undefined,
      benjiVerhaal: rc.benjiVerhaal ? { ...rc.benjiVerhaal, imageUrl: await resolveUrl(rc.benjiVerhaal.imageStorageId) } : undefined,
    };
  }
  return { ...product, imageUrl, extraTextBlocks, reviews, rustigeContent };
}

/** Haal één live product op via slug (publiek, geen auth). */
export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    // Kies expliciet het LIVE product met deze slug. Als er tijdelijk twee producten
    // dezelfde slug hebben (bijv. bij het overzetten van een kopie naar de schone
    // URL), pakken we altijd de live variant en nooit per ongeluk de offline versie.
    const product = await ctx.db
      .query("checkoutProducts")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .filter((q) => q.eq(q.field("isLive"), true))
      .first();
    if (!product) return null;
    return await resolveProduct(ctx, product);
  },
});

/**
 * Concept-preview: haal een product op via slug ongeacht of het live is.
 * Alleen voor ingelogde admins (token vereist) — zo kan een pagina bekeken
 * worden vóórdat hij live gezet wordt.
 */
export const getBySlugPreview = query({
  args: { slug: v.string(), adminToken: v.string() },
  handler: async (ctx, args) => {
    await checkAdmin(ctx, args.adminToken);
    const product = await ctx.db
      .query("checkoutProducts")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();
    if (!product) return null;
    return await resolveProduct(ctx, product);
  },
});

/** Admin: genereer upload URL voor afbeeldingen */
export const generateUploadUrl = mutation({
  args: { adminToken: v.string() },
  handler: async (ctx, args) => {
    await checkAdmin(ctx, args.adminToken);
    return ctx.storage.generateUploadUrl();
  },
});

/** Maak een nieuw checkout product aan (admin only). */
export const create = mutation({
  args: {
    adminToken: v.string(),
    slug: v.string(),
    name: v.string(),
    kortNaam: v.optional(v.string()),
    verliesType: v.optional(v.string()),
    description: v.optional(v.string()),
    priceInCents: v.number(),
    stripePriceId: v.optional(v.string()),
    subscriptionType: v.string(),
    buttonText: v.optional(v.string()),
    trustText: v.optional(v.string()),
    quoteText: v.optional(v.string()),
    prijsLabel: v.optional(v.string()),
    termsCheckboxEnabled: v.optional(v.boolean()),
    termsShowVoorwaarden: v.optional(v.boolean()),
    termsShowPrivacy: v.optional(v.boolean()),
    optInEnabled: v.optional(v.boolean()),
    optInText: v.optional(v.string()),
    btwTariefProcent: v.optional(v.number()),
    herroepingTitle: v.optional(v.string()),
    herroepingText: v.optional(v.string()),
    imageStorageId: v.optional(v.id("_storage")),
    isLive: v.boolean(),
    accessDays: v.optional(v.number()),
    followUpEmailSubject: v.optional(v.string()),
    followUpEmailBody: v.optional(v.string()),
    giftEnabled: v.optional(v.boolean()),
    b2bEnabled: v.optional(v.boolean()),
    evenHouvastPopupEnabled: v.optional(v.boolean()),
    evenHouvastPopupTekst: v.optional(v.string()),
    evenHouvastPopupKnopTekst: v.optional(v.string()),
    evenHouvastPopupKnopUrl: v.optional(v.string()),
    evenHouvastPopupKnopKleur: v.optional(v.string()),
    giftVariants: v.optional(v.array(v.object({
      label: v.string(),
      priceInCents: v.number(),
      billingPeriod: v.union(v.literal("monthly"), v.literal("quarterly"), v.literal("half_yearly"), v.literal("yearly")),
      accessDays: v.number(),
    }))),
    addOnEnabled: v.optional(v.boolean()),
    addOnLabel: v.optional(v.string()),
    addOnDescription: v.optional(v.string()),
    addOnPriceInCents: v.optional(v.number()),
    addOnType: v.optional(v.string()),
    addOnAccessDays: v.optional(v.number()),
    benefits: v.optional(v.array(v.string())),
    reviews: v.optional(v.array(v.object({
      author: v.string(),
      role: v.optional(v.string()),
      text: v.string(),
      imageStorageId: v.optional(v.id("_storage")),
    }))),
    extraTextBlocks: v.optional(v.array(v.object({
      title: v.optional(v.string()),
      content: v.string(),
      imageStorageId: v.optional(v.id("_storage")),
    }))),
    checkoutLayout: v.optional(v.string()),
    rustigeContent: v.optional(rustigeContentValidator),
    kaalKop: v.optional(v.string()),
    kaalSub: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await checkAdmin(ctx, args.adminToken);
    const now = Date.now();
    return await ctx.db.insert("checkoutProducts", {
      slug: args.slug,
      name: args.name,
      kortNaam: args.kortNaam,
      verliesType: args.verliesType,
      description: args.description,
      priceInCents: args.priceInCents,
      stripePriceId: args.stripePriceId,
      subscriptionType: args.subscriptionType,
      buttonText: args.buttonText,
      trustText: args.trustText,
      quoteText: args.quoteText,
      prijsLabel: args.prijsLabel,
      termsCheckboxEnabled: args.termsCheckboxEnabled,
      termsShowVoorwaarden: args.termsShowVoorwaarden,
      termsShowPrivacy: args.termsShowPrivacy,
      optInEnabled: args.optInEnabled,
      optInText: args.optInText,
      btwTariefProcent: args.btwTariefProcent,
      herroepingTitle: args.herroepingTitle,
      herroepingText: args.herroepingText,
      imageStorageId: args.imageStorageId,
      isLive: args.isLive,
      accessDays: args.accessDays,
      followUpEmailSubject: args.followUpEmailSubject,
      followUpEmailBody: args.followUpEmailBody,
      giftEnabled: args.giftEnabled,
      b2bEnabled: args.b2bEnabled,
      evenHouvastPopupEnabled: args.evenHouvastPopupEnabled,
      evenHouvastPopupTekst: args.evenHouvastPopupTekst,
      evenHouvastPopupKnopTekst: args.evenHouvastPopupKnopTekst,
      evenHouvastPopupKnopUrl: args.evenHouvastPopupKnopUrl,
      evenHouvastPopupKnopKleur: args.evenHouvastPopupKnopKleur,
      giftVariants: args.giftVariants,
      addOnEnabled: args.addOnEnabled,
      addOnLabel: args.addOnLabel,
      addOnDescription: args.addOnDescription,
      addOnPriceInCents: args.addOnPriceInCents,
      addOnType: args.addOnType,
      addOnAccessDays: args.addOnAccessDays,
      benefits: args.benefits,
      reviews: args.reviews,
      extraTextBlocks: args.extraTextBlocks,
      checkoutLayout: args.checkoutLayout,
      rustigeContent: args.rustigeContent,
      kaalKop: args.kaalKop,
      kaalSub: args.kaalSub,
      createdAt: now,
      updatedAt: now,
    });
  },
});

/** Pas een bestaand checkout product aan (admin only). */
export const update = mutation({
  args: {
    adminToken: v.string(),
    id: v.id("checkoutProducts"),
    clearImage: v.optional(v.boolean()), // true = product-afbeelding expliciet wissen
    slug: v.optional(v.string()),
    name: v.optional(v.string()),
    kortNaam: v.optional(v.string()),
    verliesType: v.optional(v.string()),
    description: v.optional(v.string()),
    priceInCents: v.optional(v.number()),
    stripePriceId: v.optional(v.string()),
    subscriptionType: v.optional(v.string()),
    buttonText: v.optional(v.string()),
    trustText: v.optional(v.string()),
    quoteText: v.optional(v.string()),
    prijsLabel: v.optional(v.string()),
    termsCheckboxEnabled: v.optional(v.boolean()),
    termsShowVoorwaarden: v.optional(v.boolean()),
    termsShowPrivacy: v.optional(v.boolean()),
    optInEnabled: v.optional(v.boolean()),
    optInText: v.optional(v.string()),
    btwTariefProcent: v.optional(v.number()),
    herroepingTitle: v.optional(v.string()),
    herroepingText: v.optional(v.string()),
    imageStorageId: v.optional(v.id("_storage")),
    isLive: v.optional(v.boolean()),
    accessDays: v.optional(v.number()),
    followUpEmailSubject: v.optional(v.string()),
    followUpEmailBody: v.optional(v.string()),
    giftEnabled: v.optional(v.boolean()),
    b2bEnabled: v.optional(v.boolean()),
    evenHouvastPopupEnabled: v.optional(v.boolean()),
    evenHouvastPopupTekst: v.optional(v.string()),
    evenHouvastPopupKnopTekst: v.optional(v.string()),
    evenHouvastPopupKnopUrl: v.optional(v.string()),
    evenHouvastPopupKnopKleur: v.optional(v.string()),
    giftVariants: v.optional(v.array(v.object({
      label: v.string(),
      priceInCents: v.number(),
      billingPeriod: v.union(v.literal("monthly"), v.literal("quarterly"), v.literal("half_yearly"), v.literal("yearly")),
      accessDays: v.number(),
    }))),
    addOnEnabled: v.optional(v.boolean()),
    addOnLabel: v.optional(v.string()),
    addOnDescription: v.optional(v.string()),
    addOnPriceInCents: v.optional(v.number()),
    addOnType: v.optional(v.string()),
    addOnAccessDays: v.optional(v.number()),
    benefits: v.optional(v.array(v.string())),
    reviews: v.optional(v.array(v.object({
      author: v.string(),
      role: v.optional(v.string()),
      text: v.string(),
      imageStorageId: v.optional(v.id("_storage")),
    }))),
    extraTextBlocks: v.optional(v.array(v.object({
      title: v.optional(v.string()),
      content: v.string(),
      imageStorageId: v.optional(v.id("_storage")),
    }))),
    checkoutLayout: v.optional(v.string()),
    rustigeContent: v.optional(rustigeContentValidator),
    kaalKop: v.optional(v.string()),
    kaalSub: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await checkAdmin(ctx, args.adminToken);
    const { adminToken, id, clearImage, ...fields } = args;
    const patch: Record<string, unknown> = { updatedAt: Date.now() };
    for (const [key, val] of Object.entries(fields)) {
      if (val !== undefined) patch[key] = val;
    }
    // Afbeelding expliciet verwijderd in de admin → veld wissen (undefined verwijdert het in Convex)
    if (clearImage) patch.imageStorageId = undefined;
    // Kassakoopje uitgezet → velden expliciet wissen (undefined verwijdert het veld in Convex)
    if (args.addOnEnabled === false) {
      patch.addOnLabel = undefined;
      patch.addOnDescription = undefined;
      patch.addOnPriceInCents = undefined;
      patch.addOnType = undefined;
      patch.addOnAccessDays = undefined;
    }
    await ctx.db.patch(id, patch);
  },
});

/**
 * Zet de "er-zijn" checkout op de kale layout: alleen een warme kop + het
 * betaalformulier, geen herhaalde verkoop-uitleg (de LP doet dat werk al).
 * Via internalMutation omdat de admin-update een ingelogde sessie vereist.
 * Draaien met: npx convex run checkoutProducts:zetErZijnCheckoutKaal
 */
export const zetErZijnCheckoutKaal = internalMutation({
  args: {},
  handler: async (ctx) => {
    const product = await ctx.db
      .query("checkoutProducts")
      .withIndex("by_slug", (q) => q.eq("slug", "er-zijn"))
      .filter((q) => q.eq(q.field("isLive"), true))
      .first();
    if (!product) return { error: "er-zijn niet gevonden" };
    await ctx.db.patch(product._id, {
      checkoutLayout: "kaal",
      kaalKop: "Je hoeft de perfecte woorden niet te hebben.",
      kaalSub:
        "Je rondt het hier rustig af. Er Zijn staat meteen na je aankoop in je inbox, klaar om te bewaren voor wanneer je het nodig hebt.",
      optInEnabled: true,
      optInText:
        "Houd me af en toe op de hoogte van nieuwe handreikingen en berichten van Ien. Je kunt je altijd uitschrijven.",
      btwTariefProcent: 6, // e-boek: Zweeds verlaagd boekentarief
      updatedAt: Date.now(),
    });
    return { kaalGezet: true, id: product._id };
  },
});

/**
 * Maak de Er Zijn-checkout herkenbaar als voortzetting van het blog-productblok:
 * zelfde boek-cover, titel, subtitel, bullets en knoplabel als op de kaart die de
 * bezoeker net verliet. Vult de hero van de rustige layout. Draaien met:
 * npx convex run checkoutProducts:_zetErZijnCheckoutKaart
 */
export const _zetErZijnCheckoutKaart = internalMutation({
  args: {},
  handler: async (ctx) => {
    const product = await ctx.db
      .query("checkoutProducts")
      .withIndex("by_slug", (q) => q.eq("slug", "er-zijn"))
      .filter((q) => q.eq(q.field("isLive"), true))
      .first();
    if (!product) return { error: "er-zijn niet gevonden" };
    const rc: any = product.rustigeContent ?? {};
    const hero = {
      ...(rc.hero ?? {}),
      imageStorageId: product.imageStorageId, // de boek-cover, net als op de kaart
      titel: "Er Zijn",
      subtitel: "Wat je zegt als je niet weet wat je moet zeggen",
      intro:
        "Iemand in je omgeving heeft verdriet, en je wilt er zijn. Maar wat zeg je dan? Dit boekje helpt je op weg.",
      bullets: [
        "Woorden die wél troosten bij verlies, verdriet of eenzaamheid",
        "Wat je beter niet zegt, en wat je in plaats daarvan kunt doen",
        "Een spiekbriefje met zinnen om te sturen of te zeggen",
        "68 pagina's, direct in je inbox",
      ],
      buttonText: "Download het boekje",
      buttonEnabled: true,
    };
    await ctx.db.patch(product._id, {
      checkoutLayout: "rustig",
      rustigeContent: { ...rc, hero },
      updatedAt: Date.now(),
    });
    return { gezet: true, id: product._id };
  },
});

/**
 * Eenmalig: zet "69 pagina" overal om naar "68 pagina" in de live Er Zijn-content
 * (landingPage + checkout-product(en)). Diepe string-vervanging, raakt verder niets.
 * Draaien: npx convex run checkoutProducts:_zet68PaginasErZijn
 */
export const _zet68PaginasErZijn = internalMutation({
  args: {},
  handler: async (ctx) => {
    const vervang = (v: any): any => {
      if (typeof v === "string") return v.split("69 pagina").join("68 pagina");
      if (Array.isArray(v)) return v.map(vervang);
      if (v && typeof v === "object") {
        const o: any = {};
        for (const k of Object.keys(v)) o[k] = vervang(v[k]);
        return o;
      }
      return v;
    };
    const rapport: string[] = [];
    const lp = await ctx.db
      .query("landingPages")
      .withIndex("by_slug", (q) => q.eq("slug", "er-zijn"))
      .first();
    if (lp) {
      const { _id, _creationTime, ...rest } = lp as any;
      await ctx.db.replace(_id, vervang(rest));
      rapport.push("landingPage er-zijn");
    }
    const producten = await ctx.db
      .query("checkoutProducts")
      .withIndex("by_slug", (q) => q.eq("slug", "er-zijn"))
      .collect();
    for (const p of producten) {
      const { _id, _creationTime, ...rest } = p as any;
      await ctx.db.replace(_id, vervang(rest));
      rapport.push(`checkout ${_id}`);
    }
    return { rapport };
  },
});

/** Verwijder een checkout product (admin only). */
export const remove = mutation({
  args: {
    adminToken: v.string(),
    id: v.id("checkoutProducts"),
  },
  handler: async (ctx, args) => {
    await checkAdmin(ctx, args.adminToken);
    await ctx.db.delete(args.id);
  },
});


/** Eenmalige setup: btw per product. E-boeken 6%, diensten 25%. */
export const zetBtwTarieven = internalMutation({
  args: {},
  handler: async (ctx) => {
    const eboeken = new Set(["er-zijn", "troostende-woorden"]);
    const rows = await ctx.db.query("checkoutProducts").collect();
    const resultaat: { slug: string; btw: number }[] = [];
    for (const p of rows) {
      const btw = eboeken.has(p.slug) ? 6 : 25;
      await ctx.db.patch(p._id, { btwTariefProcent: btw, updatedAt: Date.now() });
      resultaat.push({ slug: p.slug, btw });
    }
    return resultaat;
  },
});

/**
 * Zet de prijs van alle Niet Alleen-checkouts op een nieuw bedrag (in centen).
 * Alleen de NA-gebrande checkouts (subscriptionType "niet_alleen"), NIET de
 * Even Houvast-klonen (slug "even-houvast-*"). Geeft een rapport terug van wat
 * er veranderde. Draaien via: npx convex run --prod checkoutProducts:zetNietAlleenPrijs '{"prijsCenten":4900}'
 */
export const zetNietAlleenPrijs = internalMutation({
  args: { prijsCenten: v.number() },
  handler: async (ctx, args) => {
    const rows = await ctx.db.query("checkoutProducts").collect();
    const rapport: { slug: string; subscriptionType?: string; oud: number; nieuw: number; actie: string }[] = [];
    for (const p of rows) {
      const isNA = p.subscriptionType === "niet_alleen";
      const isEvenHouvast = p.slug.startsWith("even-houvast");
      if (!isNA || isEvenHouvast) continue;
      const oud = p.priceInCents;
      if (oud === args.prijsCenten) {
        rapport.push({ slug: p.slug, subscriptionType: p.subscriptionType, oud, nieuw: oud, actie: "ongewijzigd" });
        continue;
      }
      await ctx.db.patch(p._id, { priceInCents: args.prijsCenten, updatedAt: Date.now() });
      rapport.push({ slug: p.slug, subscriptionType: p.subscriptionType, oud, nieuw: args.prijsCenten, actie: "bijgewerkt" });
    }
    return { aantalBijgewerkt: rapport.filter((r) => r.actie === "bijgewerkt").length, rapport };
  },
});
