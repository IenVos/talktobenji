import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

/**
 * Omzet rechtstreeks uit Stripe. De bron van waarheid voor "wat is er echt betaald"
 * is Stripe zelf, niet de app-tabellen (profielen/abonnementen) — die kunnen
 * test-/handmatige records bevatten zonder echte betaling. Deze route leest alle
 * GESLAAGDE betalingen op en koppelt ze aan de producten uit de checkout-catalogus,
 * zodat het overzicht altijd 1-op-1 matcht met het Stripe-dashboard.
 */
export async function GET(req: NextRequest) {
  const adminToken = req.headers.get("authorization") ?? "";
  try {
    await convex.query(api.adminAuth.validateToken, { adminToken });
  } catch {
    return NextResponse.json({ error: "Niet geautoriseerd" }, { status: 401 });
  }

  if (!process.env.STRIPE_SECRET_KEY) {
    return NextResponse.json({ error: "Stripe niet geconfigureerd" }, { status: 500 });
  }

  // Productcatalogus uit Convex (voor koppeling + "producten die te koop zijn").
  let catalogusRaw: any[] = [];
  try {
    catalogusRaw = await convex.query(api.checkoutProducts.list, { adminToken });
  } catch {
    catalogusRaw = [];
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2025-02-24.acacia" });

  // Koppel een Stripe-betaling aan een catalogusproduct. Match op subscriptionType
  // (+ verliesType waar dat telt), met de productnaam uit de metadata als terugval.
  function matchProduct(m: Stripe.Metadata): { slug: string; name: string } {
    const subType = m.subscriptionType;
    const verlies = m.verlies_type ?? null;
    let p =
      catalogusRaw.find(
        (x) => x.subscriptionType === subType && (x.verliesType ?? null) === verlies
      ) ||
      (subType ? catalogusRaw.find((x) => x.subscriptionType === subType) : undefined) ||
      (m.productNaam
        ? catalogusRaw.find((x) => x.name === m.productNaam || x.kortNaam === m.productNaam)
        : undefined);
    if (p) return { slug: p.slug, name: p.kortNaam ?? p.name };
    // Niet in de catalogus (bijv. Troostplek): synthese uit de metadata, zodat de
    // betaling nooit uit de omzet valt.
    const label = m.productNaam || subType || "Overig";
    const key = (subType || m.productNaam || "overig").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    return { slug: `x-${key}`, name: label };
  }

  // Alle geslaagde betalingen vanaf de programmastart (maart 2026).
  const START = new Date(2026, 2, 1);
  const createdGte = Math.floor(START.getTime() / 1000);

  type Sale = { ts: number; amount: number; slug: string; name: string };
  const sales: Sale[] = [];
  const debug: any[] = [];
  let hasMore = true;
  let startingAfter: string | undefined;
  while (hasMore) {
    const list = await stripe.paymentIntents.list({
      limit: 100,
      created: { gte: createdGte },
      expand: ["data.latest_charge"],
      ...(startingAfter && { starting_after: startingAfter }),
    });
    for (const pi of list.data) {
      if (pi.status !== "succeeded") continue;
      // Terugbetalingen eraf: de PI-status blijft "succeeded", maar geld dat is
      // terugbetaald is geen omzet. Volledig terugbetaald = helemaal niet meetellen.
      const charge = (pi.latest_charge && typeof pi.latest_charge !== "string")
        ? (pi.latest_charge as Stripe.Charge)
        : null;
      const refunded = charge?.amount_refunded ?? 0;
      const netAmount = (pi.amount - refunded) / 100;
      const prod = matchProduct(pi.metadata);
      debug.push({
        datum: new Date(pi.created * 1000).toLocaleDateString("nl-NL"),
        bruto: pi.amount / 100,
        terugbetaald: refunded / 100,
        netto: netAmount,
        product: prod.name,
        methode: charge?.payment_method_details?.type ?? "?",
        naam: charge?.billing_details?.name ?? pi.metadata.naam ?? "",
      });
      if (netAmount <= 0) continue; // volledig terugbetaald
      sales.push({ ts: pi.created * 1000, amount: netAmount, slug: prod.slug, name: prod.name });
    }
    hasMore = list.has_more;
    startingAfter = list.data.length > 0 ? list.data[list.data.length - 1].id : undefined;
    if (!startingAfter) hasMore = false;
  }

  // Verkochte producten (voor grafiek/tabel). priceInCents = gemiddelde prijs van dat
  // product, zodat de gestapelde staaf precies de omzet reproduceert.
  const bySlug = new Map<string, { slug: string; name: string; totaal: number; count: number }>();
  for (const s of sales) {
    const e = bySlug.get(s.slug) ?? { slug: s.slug, name: s.name, totaal: 0, count: 0 };
    e.totaal += s.amount;
    e.count += 1;
    e.name = s.name;
    bySlug.set(s.slug, e);
  }
  const products = [...bySlug.values()].map((e) => ({
    slug: e.slug,
    name: e.name,
    subscriptionType: "",
    priceInCents: e.count > 0 ? Math.round((e.totaal / e.count) * 100) : 0,
  }));

  // Maand-aggregatie: maart 2026 t/m huidige maand.
  const now = new Date();
  const maandNamen = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
  const aantalMaanden = (now.getFullYear() - 2026) * 12 + (now.getMonth() - 2) + 1;
  const maanden = [];
  for (let i = 0; i < aantalMaanden; i++) {
    const d = new Date(2026, 2 + i, 1);
    const mStart = d.getTime();
    const mEnd = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
    const mSales = sales.filter((s) => s.ts >= mStart && s.ts < mEnd);
    const perProduct: Record<string, number> = {};
    for (const p of products) perProduct[p.slug] = mSales.filter((s) => s.slug === p.slug).length;
    maanden.push({
      maand: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: `${maandNamen[d.getMonth()]} '${String(d.getFullYear()).slice(2)}`,
      aankopen: mSales.length,
      omzet: Math.round(mSales.reduce((s, x) => s + x.amount, 0) * 100) / 100,
      perProduct,
    });
  }

  const jaarStart = new Date(now.getFullYear(), 0, 1).getTime();
  const maandStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const ytd = sales.filter((s) => s.ts >= jaarStart);
  const mtd = sales.filter((s) => s.ts >= maandStart);
  const totaal = sales.reduce((s, x) => s + x.amount, 0);

  // Producten die te koop staan (live catalogus).
  const catalogus = catalogusRaw
    .filter((p) => p.isLive)
    .map((p) => ({
      slug: p.slug,
      name: p.kortNaam ?? p.name,
      volledigeNaam: p.name,
      prijs: p.priceInCents / 100,
      prijsLabel: p.prijsLabel || "Eenmalig",
    }))
    .sort((a, b) => a.prijs - b.prijs);

  return NextResponse.json({
    bron: "stripe",
    debug,
    products,
    maanden,
    catalogus,
    totaalYTD: Math.round(ytd.reduce((s, x) => s + x.amount, 0) * 100) / 100,
    aankopenYTD: ytd.length,
    totaalMTD: Math.round(mtd.reduce((s, x) => s + x.amount, 0) * 100) / 100,
    aankopenMTD: mtd.length,
    gemiddeldeOrderwaarde: sales.length ? Math.round((totaal / sales.length) * 100) / 100 : 0,
    totaalAllesTijd: Math.round(totaal * 100) / 100,
  });
}
