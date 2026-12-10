/**
 * Gedenkplekken: aanmaken, tonen (publiek + beheer), herinneringen plaatsen en
 * modereren, hartjes. De maker beheert via een geheime sleutel (beheertoken) —
 * geen admin, geen inlog.
 */
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";

/** Woorden die nooit een slug mogen worden (bestaande top-level routes + risico). */
const GERESERVEERD = new Set([
  "admin", "account", "afscheid", "afspraak", "algemene-voorwaarden", "alleen-dragen",
  "api", "bedankt", "benji", "benji-nacht", "benji-start", "betaald", "betalen", "blog",
  "cadeau-inwisselen", "chat", "contact", "even-houvast", "faq", "gedenkplek", "gesprek",
  "home-concept", "houvast", "icon", "inloggen", "kennismaking", "layout", "media",
  "midden-in-de-nacht", "mijn-gesprekken", "na-verlies", "niet-alleen", "niet-alleen-a",
  "niet-alleen-b", "niet-alleen-betaald", "niet-alleen-nl", "not-found", "over-ien",
  "page", "plan", "prijzen", "privacy", "registreren", "robots", "sitemap",
  "talk-to-people", "thema", "verificeer-email", "voor-jou", "waarom-benji",
  "wachtwoord-resetten", "wachtwoord-vergeten", "wat-kost-benji", "favicon", "public",
  "_next", "manifest",
]);

function slugify(input: string): string {
  return (input || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // accenten weg
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

function willekeurigeToken(): string {
  const alf = "abcdefghijklmnopqrstuvwxyz0123456789";
  let s = "";
  for (let i = 0; i < 24; i++) s += alf[Math.floor(Math.random() * alf.length)];
  return s;
}

/**
 * Korte, onraadbare code die vóór de naam in de slug komt (bijv. "k7m2p9-storm"),
 * zodat een "alleen met de link"-plek niet te raden/vinden is. Zonder verwarrende
 * tekens (l, o, 0, 1). 32^6 ≈ 1 miljard mogelijkheden.
 */
function kortToken(lengte = 6): string {
  const alf = "abcdefghijkmnpqrstuvwxyz23456789";
  let s = "";
  for (let i = 0; i < lengte; i++) s += alf[Math.floor(Math.random() * alf.length)];
  return s;
}

/** Zelfde webhook-secret als de rest van de betaalflow (checkoutHerstel/facturen). */
function secretOk(secret: string): boolean {
  return secret === (process.env.STRIPE_INTERNAL_SECRET ?? process.env.KENNISSHOP_WEBHOOK_SECRET);
}

async function isVrij(ctx: any, slug: string): Promise<boolean> {
  if (!slug || GERESERVEERD.has(slug)) return false;
  const bestaand = await ctx.db
    .query("gedenkplekken")
    .withIndex("by_slug", (q: any) => q.eq("slug", slug))
    .first();
  return !bestaand;
}

/**
 * "Betalen om te delen": is deze plek publiek zichtbaar/deelbaar?
 * - Plekken van vóór het deel-slot hebben geen `online`-veld (undefined) en
 *   blijven zichtbaar (grandfather, niets wordt met terugwerkende kracht verborgen).
 * - Nieuwe plekken starten op `online: false` (alleen de maker ziet 'm, via de
 *   beheersleutel) en gaan op `true` zodra er betaald is (`verlengBetaling`).
 * - Een betaalde plek waarvan de termijn is verlopen telt niet meer als online.
 */
function isOnline(plek: any): boolean {
  if (plek.online === undefined) return true; // van vóór het deel-slot: zichtbaar
  if (!plek.online) return false;
  if (plek.betaaldTot != null && plek.betaaldTot <= Date.now()) return false;
  return true;
}

async function vormPlek(ctx: any, plek: any, berichten: any[], beheer: boolean) {
  const fotoUrl = plek.hoofdfotoStorageId
    ? await ctx.storage.getUrl(plek.hoofdfotoStorageId)
    : null;
  const items = await Promise.all(
    berichten.map(async (b) => ({
      id: b._id,
      naam: b.naam,
      tekst: b.tekst,
      fotoUrl: b.fotoStorageId ? await ctx.storage.getUrl(b.fotoStorageId) : null,
      goedgekeurd: b.goedgekeurd,
      aangemaakt: b.aangemaakt,
    }))
  );
  return {
    slug: plek.slug,
    type: plek.type,
    naam: plek.naam,
    vanaf: plek.vanaf ?? null,
    tot: plek.tot ?? null,
    herinnering: plek.herinnering,
    fotoUrl,
    zichtbaarheid: plek.zichtbaarheid,
    betaald: plek.betaald,
    betaaldTot: plek.betaaldTot ?? null,
    online: isOnline(plek),
    hartjes: plek.hartjes,
    berichten: items,
    beheer,
  };
}

/** Upload-URL voor een foto (hoofdfoto of bij een herinnering). */
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => await ctx.storage.generateUploadUrl(),
});

/** Live check tijdens het typen: is deze naam-link vrij? Zo niet: suggesties. */
export const slugCheck = query({
  args: { gewenst: v.string() },
  handler: async (ctx, { gewenst }) => {
    const basis = slugify(gewenst);
    if (!basis) return { slug: "", beschikbaar: false, suggesties: [] as string[] };
    if (await isVrij(ctx, basis)) return { slug: basis, beschikbaar: true, suggesties: [] };

    const kandidaten = [
      `onze-${basis}`,
      `lieve-${basis}`,
      `${basis}-voor-altijd`,
      `${basis}-herinnering`,
      `${basis}-2`,
      `${basis}-3`,
    ].map(slugify);
    const suggesties: string[] = [];
    for (const k of kandidaten) {
      if (await isVrij(ctx, k)) {
        suggesties.push(k);
        if (suggesties.length >= 3) break;
      }
    }
    return { slug: basis, beschikbaar: false, suggesties };
  },
});

/** Maak een nieuwe gedenkplek. Geeft de slug + de geheime beheersleutel terug. */
export const maakPlek = mutation({
  args: {
    type: v.union(v.literal("huisdier"), v.literal("mens")),
    naam: v.string(),
    gewensteSlug: v.string(),
    vanaf: v.optional(v.string()),
    tot: v.optional(v.string()),
    herinnering: v.string(),
    hoofdfotoStorageId: v.optional(v.id("_storage")),
    zichtbaarheid: v.union(v.literal("link"), v.literal("openbaar")),
    makerEmail: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const naam = args.naam.trim();
    if (!naam) throw new Error("Naam is verplicht");
    if (!args.herinnering.trim()) throw new Error("Herinnering is verplicht");

    // Onraadbare URL: korte willekeurige code vóór de leesbare naam (code-naam),
    // zodat "alleen met de link"-plekken niet te raden/vinden zijn. De code wordt
    // altijd server-side gezet; de naam staat als laatste (mooier).
    const leesbaar = slugify(args.gewensteSlug || naam) || "plek";
    let slug = `${kortToken()}-${leesbaar}`;
    // Botsing is vrijwel onmogelijk, maar voor de zekerheid een nieuwe code.
    for (let p = 0; p < 6 && !(await isVrij(ctx, slug)); p++) {
      slug = `${kortToken()}-${leesbaar}`;
    }

    const beheertoken = willekeurigeToken();
    await ctx.db.insert("gedenkplekken", {
      slug,
      type: args.type,
      naam,
      vanaf: args.vanaf?.trim() || undefined,
      tot: args.tot?.trim() || undefined,
      herinnering: args.herinnering.trim(),
      hoofdfotoStorageId: args.hoofdfotoStorageId,
      beheertoken,
      makerEmail: args.makerEmail?.trim() || undefined,
      zichtbaarheid: args.zichtbaarheid,
      betaald: false,
      online: false, // "betalen om te delen": nieuwe plek is alleen voor de maker tot er betaald is
      hartjes: 0,
      aangemaakt: Date.now(),
    });

    // Stuur de maker meteen een mail met de deel- en beheer-link.
    const email = args.makerEmail?.trim();
    if (email) {
      await ctx.scheduler.runAfter(0, internal.emails.sendGedenkWelkom, {
        naar: email,
        plekNaam: naam,
        slug,
        beheertoken,
        // Voor het voorbeeld-kaartje in de mail (foto + info van de plek).
        vanaf: args.vanaf?.trim() || undefined,
        tot: args.tot?.trim() || undefined,
        herinnering: args.herinnering.trim(),
        fotoStorageId: args.hoofdfotoStorageId,
      });
    }

    return { slug, beheertoken };
  },
});

/** Publieke plek: alleen goedgekeurde herinneringen. */
export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const plek = await ctx.db
      .query("gedenkplekken")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .first();
    if (!plek) return null;
    // Deel-slot: zolang er niet betaald is, geeft de server geen inhoud vrij aan
    // het publiek. Bezoekers (zonder beheersleutel) zien alleen "nog niet online";
    // de maker ziet de plek wél, via getBeheer. Zo kan niemand het betalen
    // omzeilen door de link zelf rond te sturen.
    // Nog niet online: alleen de naam vrijgeven (voor de "nog niet online"-pagina),
    // verder niets. Zo weet een bezoeker met de link om welke plek het gaat.
    if (!isOnline(plek)) return { online: false as const, naam: plek.naam };
    const alle = await ctx.db
      .query("gedenkBerichten")
      .withIndex("by_gedenkplek", (q) => q.eq("gedenkplekId", plek._id))
      .collect();
    const zichtbaar = alle
      .filter((b) => b.goedgekeurd)
      .sort((a, b) => b.aangemaakt - a.aangemaakt);
    return { ...(await vormPlek(ctx, plek, zichtbaar, false)), online: true as const };
  },
});

/** Beheer-stand: plek + álle herinneringen (incl. wachtrij). Vereist de sleutel. */
export const getBeheer = query({
  args: { slug: v.string(), sleutel: v.string() },
  handler: async (ctx, { slug, sleutel }) => {
    const plek = await ctx.db
      .query("gedenkplekken")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .first();
    if (!plek || plek.beheertoken !== sleutel) return null;
    const alle = (
      await ctx.db
        .query("gedenkBerichten")
        .withIndex("by_gedenkplek", (q) => q.eq("gedenkplekId", plek._id))
        .collect()
    ).sort((a, b) => b.aangemaakt - a.aangemaakt);
    // In beheer-stand (sleutel vereist) mag de maker z'n eigen e-mail terugzien,
    // o.a. om 'm voor te vullen op het betaalpaneel. Blijft uit de publieke query.
    return { ...(await vormPlek(ctx, plek, alle, true)), makerEmail: plek.makerEmail ?? null };
  },
});

/** Bezoeker plaatst een herinnering. Staat standaard in de wacht. */
export const plaatsBericht = mutation({
  args: {
    slug: v.string(),
    naam: v.string(),
    tekst: v.string(),
    fotoStorageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    const plek = await ctx.db
      .query("gedenkplekken")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();
    if (!plek) throw new Error("Plek niet gevonden");
    const naam = args.naam.trim();
    const tekst = args.tekst.trim();
    if (!naam || !tekst) throw new Error("Naam en tekst zijn verplicht");

    await ctx.db.insert("gedenkBerichten", {
      gedenkplekId: plek._id,
      naam,
      tekst,
      fotoStorageId: args.fotoStorageId,
      goedgekeurd: false,
      aangemaakt: Date.now(),
    });

    // Seintje-mail aan de maker (als er een adres is). Draait los van deze
    // mutatie: een mislukte mail blokkeert het plaatsen nooit.
    if (plek.makerEmail) {
      await ctx.scheduler.runAfter(0, internal.emails.sendGedenkSeintje, {
        naar: plek.makerEmail,
        plekNaam: plek.naam,
        slug: plek.slug,
        beheertoken: plek.beheertoken,
        vanWie: naam,
        tekst,
      });
    }
    return { ok: true };
  },
});

/** Hartje loslaten: teller +1. */
export const laatHartjeLos = mutation({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const plek = await ctx.db
      .query("gedenkplekken")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .first();
    if (!plek) throw new Error("Plek niet gevonden");
    await ctx.db.patch(plek._id, { hartjes: plek.hartjes + 1 });
    return { hartjes: plek.hartjes + 1 };
  },
});

/** Maker keurt een herinnering goed (inline, via de sleutel). */
export const keurBerichtGoed = mutation({
  args: { berichtId: v.id("gedenkBerichten"), sleutel: v.string() },
  handler: async (ctx, { berichtId, sleutel }) => {
    const bericht = await ctx.db.get(berichtId);
    if (!bericht) throw new Error("Bericht niet gevonden");
    const plek = await ctx.db.get(bericht.gedenkplekId);
    if (!plek || plek.beheertoken !== sleutel) throw new Error("Geen toegang");
    await ctx.db.patch(berichtId, { goedgekeurd: true });
    return { ok: true };
  },
});

/** Maker wijzigt de hoofdfoto (inline, via de sleutel). Oude foto wordt opgeruimd. */
export const wijzigHoofdfoto = mutation({
  args: {
    slug: v.string(),
    sleutel: v.string(),
    hoofdfotoStorageId: v.id("_storage"),
  },
  handler: async (ctx, { slug, sleutel, hoofdfotoStorageId }) => {
    const plek = await ctx.db
      .query("gedenkplekken")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .first();
    if (!plek || plek.beheertoken !== sleutel) throw new Error("Geen toegang");
    const oud = plek.hoofdfotoStorageId;
    await ctx.db.patch(plek._id, { hoofdfotoStorageId });
    if (oud && oud !== hoofdfotoStorageId) {
      try {
        await ctx.storage.delete(oud);
      } catch {
        /* oude foto al weg */
      }
    }
    return { ok: true };
  },
});

/** Maker wijzigt de herinnering/quote-tekst (inline, via de sleutel). */
export const wijzigHerinnering = mutation({
  args: {
    slug: v.string(),
    sleutel: v.string(),
    herinnering: v.string(),
  },
  handler: async (ctx, { slug, sleutel, herinnering }) => {
    const plek = await ctx.db
      .query("gedenkplekken")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .first();
    if (!plek || plek.beheertoken !== sleutel) throw new Error("Geen toegang");
    await ctx.db.patch(plek._id, { herinnering: herinnering.trim() });
    return { ok: true };
  },
});

/** Maker verwijdert de héle plek (incl. herinneringen en foto's). Via de sleutel. */
export const verwijderPlek = mutation({
  args: { slug: v.string(), sleutel: v.string() },
  handler: async (ctx, { slug, sleutel }) => {
    const plek = await ctx.db
      .query("gedenkplekken")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .first();
    if (!plek || plek.beheertoken !== sleutel) throw new Error("Geen toegang");

    const berichten = await ctx.db
      .query("gedenkBerichten")
      .withIndex("by_gedenkplek", (q) => q.eq("gedenkplekId", plek._id))
      .collect();
    for (const b of berichten) {
      if (b.fotoStorageId) {
        try {
          await ctx.storage.delete(b.fotoStorageId);
        } catch {
          /* al weg */
        }
      }
      await ctx.db.delete(b._id);
    }
    if (plek.hoofdfotoStorageId) {
      try {
        await ctx.storage.delete(plek.hoofdfotoStorageId);
      } catch {
        /* al weg */
      }
    }
    await ctx.db.delete(plek._id);
    return { ok: true };
  },
});

/**
 * M2 jaarmodel: na een geslaagde betaling (Stripe-webhook) de plek met een jaar
 * (standaard 365 dagen) online houden. Verlengt vanaf de huidige vervaldatum als
 * die nog in de toekomst ligt, anders vanaf nu. Beveiligd met het webhook-secret.
 */
export const verlengBetaling = mutation({
  args: {
    webhookSecret: v.string(),
    slug: v.string(),
    dagen: v.optional(v.number()),
  },
  handler: async (ctx, { webhookSecret, slug, dagen }) => {
    if (!secretOk(webhookSecret)) throw new Error("Geen toegang");
    const plek = await ctx.db
      .query("gedenkplekken")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .first();
    if (!plek) throw new Error("Plek niet gevonden");
    const nu = Date.now();
    const periode = (dagen && dagen > 0 ? dagen : 365) * 86400000;
    const basis = plek.betaaldTot && plek.betaaldTot > nu ? plek.betaaldTot : nu;
    const betaaldTot = basis + periode;
    // Betaald = online: vanaf nu is de plek publiek zichtbaar en deelbaar.
    // betaaldOp = datum van de EERSTE betaling (blijft staan bij verlengingen) — voor de conversie-telling in analytics.
    await ctx.db.patch(plek._id, { betaald: true, betaaldTot, online: true, betaaldOp: plek.betaaldOp ?? nu });
    return { ok: true, betaaldTot, makerEmail: plek.makerEmail ?? null, naam: plek.naam };
  },
});

/** Maker verwijdert een herinnering (inline, via de sleutel). */
export const verwijderBericht = mutation({
  args: { berichtId: v.id("gedenkBerichten"), sleutel: v.string() },
  handler: async (ctx, { berichtId, sleutel }) => {
    const bericht = await ctx.db.get(berichtId);
    if (!bericht) return { ok: true };
    const plek = await ctx.db.get(bericht.gedenkplekId);
    if (!plek || plek.beheertoken !== sleutel) throw new Error("Geen toegang");
    if (bericht.fotoStorageId) {
      try {
        await ctx.storage.delete(bericht.fotoStorageId);
      } catch {
        /* foto al weg: niets doen */
      }
    }
    await ctx.db.delete(berichtId);
    return { ok: true };
  },
});
