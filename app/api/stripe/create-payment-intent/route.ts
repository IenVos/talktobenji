import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import crypto from "crypto";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";
import { rateLimit, retryAfterMessage } from "@/lib/rate-limit";
import { calculateVat, vatFromRate, EU_COUNTRY_CODES } from "@/lib/vat";

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

// Ingelogde admins herkennen aan de admin_session-cookie (zelfde HMAC als
// /api/admin/check). Admins testen vaak en mogen niet tegen de rate-limit lopen.
function isAdminRequest(req: NextRequest): boolean {
  const token = req.cookies.get("admin_session")?.value;
  if (!token) return false;
  const secret = process.env.AUTH_SECRET || "";
  const dot = token.indexOf(".");
  if (dot === -1) return false;
  const sessionId = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  if (!sessionId || !signature) return false;
  const expected = crypto.createHmac("sha256", secret).update(sessionId).digest("hex");
  if (signature.length !== expected.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(expected, "hex"));
  } catch {
    return false;
  }
}

function generateInvoiceNumber(): string {
  const year = new Date().getFullYear();
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `TTB-${year}-${suffix}`;
}

export async function POST(req: NextRequest) {
  if (!process.env.STRIPE_SECRET_KEY) {
    return NextResponse.json({ error: "Stripe niet geconfigureerd" }, { status: 500 });
  }
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2025-02-24.acacia" });
  const {
    slug, email, name, paymentIntentId, optIn,
    isGift, recipientEmail, recipientName, personalMessage, deliveryMethod, scheduledSendDate,
    giftVariantPriceInCents, giftVariantBillingPeriod, giftVariantLabel,
    countryCode, vatNumber, benjiAddon,
    addOnPriceInCents, addOnType,
    source, sessionId, verliesType,
    gedenkplekSlug,
  } = await req.json();

  // Troostplek (gedenkplek): de betaling koppelen aan één specifieke plek, zodat de
  // webhook die plek een jaar online houdt. Alleen meelezen, nooit de prijs hieruit.
  const veiligeGedenkplekSlug =
    typeof gedenkplekSlug === "string" ? gedenkplekSlug.trim().slice(0, 50) : "";

  // Verliestype uit de LP-link (algemene NA-checkout). Alleen bekende codes toestaan,
  // zodat er geen willekeurige waarde in de mailreeks belandt.
  const GELDIGE_VERLIESTYPES = ["persoon", "huisdier", "scheiding", "relatie", "eenzaamheid", "kinderloos"];
  const veiligVerliesType =
    typeof verliesType === "string" && GELDIGE_VERLIESTYPES.includes(verliesType.trim())
      ? verliesType.trim()
      : "";

  if (!slug) {
    return NextResponse.json({ error: "Slug ontbreekt" }, { status: 400 });
  }

  // Update bestaande PaymentIntent met e-mail/naam (bij formulierindiening)
  if (paymentIntentId && email) {
    // Cadeau-variant: prijs en toegangsduur NOOIT uit de browser vertrouwen. We
    // zoeken de gekozen variant op in het product (Convex) en gebruiken díe waarden,
    // zodat niemand via een aangepast verzoek een goedkopere cadeauprijs kan afdwingen.
    let variant: { label?: string; priceInCents: number; billingPeriod: string; accessDays: number } | null = null;
    const wilVariant =
      isGift &&
      (!!giftVariantLabel ||
        !!giftVariantBillingPeriod ||
        (typeof giftVariantPriceInCents === "number" && giftVariantPriceInCents > 0));
    if (wilVariant) {
      const giftProduct = slug ? await convex.query(api.checkoutProducts.getBySlug, { slug }).catch(() => null) : null;
      const varianten: any[] = giftProduct?.giftVariants ?? [];
      variant =
        varianten.find((v) => giftVariantLabel && v.label === giftVariantLabel) ??
        varianten.find((v) => giftVariantBillingPeriod && v.billingPeriod === giftVariantBillingPeriod) ??
        null;
      if (!variant) {
        return NextResponse.json({ error: "Ongeldige cadeau-variant" }, { status: 400 });
      }
    }

    const updateParams: Stripe.PaymentIntentUpdateParams = {
      metadata: {
        email,
        name: name || "",
        optIn: optIn ? "true" : "false",
        ...(isGift && {
          isGift: "true",
          recipientEmail: recipientEmail || "",
          recipientName: recipientName || "",
          personalMessage: personalMessage || "",
          deliveryMethod: deliveryMethod || "manual",
          scheduledSendDate: scheduledSendDate ? String(scheduledSendDate) : "",
          ...(variant && {
            giftBillingPeriod: variant.billingPeriod,
            giftAccessDays: String(variant.accessDays),
            giftLabel: variant.label || "",
          }),
        }),
      },
    };
    // Cadeau met variant: bedrag naar de serverside prijs van die variant.
    if (variant) {
      updateParams.amount = variant.priceInCents;
    }
    await stripe.paymentIntents.update(paymentIntentId, updateParams);

    // Leg vast dat deze persoon naar de betaalstap gaat. Rondt hij niet af, dan
    // blijft de betaling in Stripe "onvolledig" staan en horen wij niets meer;
    // met deze poging kan de admin hem tonen en (optioneel) herinneren.
    // Fire-and-forget: mag de betaalflow nooit ophouden.
    const intern = process.env.STRIPE_INTERNAL_SECRET ?? process.env.KENNISSHOP_WEBHOOK_SECRET;
    if (intern) {
      const product = await convex.query(api.checkoutProducts.getBySlug, { slug }).catch(() => null);
      convex
        .mutation(api.checkoutHerstel.registreerPoging, {
          webhookSecret: intern,
          paymentIntentId,
          email,
          naam: name || undefined,
          slug,
          productNaam: product?.name,
          bedragCenten: product?.priceInCents,
        })
        .catch(() => {});
    }

    return NextResponse.json({ success: true });
  }

  // Rate limit alleen op het aanmaken van een NIEUWE PaymentIntent (niet op de
  // metadata-updates hierboven). Een gewone bezoeker die de pagina een paar keer
  // herlaadt zit zo niet meteen op slot; het blokkeert wel bulk-misbruik.
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  // Ingelogde admins slaan de rate-limit over (testen/preview op eigen IP).
  const { allowed, retryAfterMs } = isAdminRequest(req)
    ? { allowed: true, retryAfterMs: 0 }
    : rateLimit(`stripe:${ip}`, { maxAttempts: 30, windowMs: 60 * 60 * 1000 });
  if (!allowed) {
    return NextResponse.json(
      { error: `Te veel verzoeken. ${retryAfterMessage(retryAfterMs)}` },
      { status: 429, headers: { "Retry-After": String(Math.ceil(retryAfterMs / 1000)) } }
    );
  }

  // countryCode is verplicht bij nieuwe PaymentIntent
  if (!countryCode || typeof countryCode !== "string") {
    return NextResponse.json({ error: "Landcode ontbreekt" }, { status: 400 });
  }
  const normalizedCountry = countryCode.toUpperCase();
  const isOutsideEU = normalizedCountry === "OTHER";
  if (!isOutsideEU && !EU_COUNTRY_CODES.includes(normalizedCountry)) {
    return NextResponse.json({ error: "Ongeldige landcode" }, { status: 400 });
  }

  // Haal product op uit Convex
  const product = await convex.query(api.checkoutProducts.getBySlug, { slug });
  if (!product || !product.isLive) {
    return NextResponse.json({ error: "Product niet gevonden" }, { status: 404 });
  }

  const isBusiness = typeof vatNumber === "string" && vatNumber.trim().length >= 4;
  const effectiveCountry = isBusiness ? "OTHER" : (isOutsideEU ? "OTHER" : normalizedCountry);
  // Addon (kassakoopje): de browser mag alleen SIGNALEREN dat het is aangevinkt.
  // Prijs, type en toegangsduur halen we uit het product in Convex, zodat niemand
  // via een aangepast verzoek een goedkoper bedrag kan afdwingen.
  const wilAddon =
    benjiAddon === true ||
    (typeof addOnPriceInCents === "number" && addOnPriceInCents > 0) ||
    (typeof addOnType === "string" && addOnType.length > 0);
  const addonUitProduct =
    product.addOnEnabled === true &&
    typeof product.addOnPriceInCents === "number" &&
    product.addOnPriceInCents > 0;
  const addonPrice = !wilAddon
    ? 0
    : addonUitProduct
      ? product.addOnPriceInCents!
      : benjiAddon === true
        ? 1000 // legacy: /niet-alleen-nl/betalen zonder addon-config op het product
        : 0;
  const addonType = addonPrice > 0
    ? (addonUitProduct ? (product.addOnType ?? "") : "benji_access")
    : "";
  const addonAccessDays = addonPrice > 0
    ? (addonUitProduct ? (product.addOnAccessDays ?? 30) : 30)
    : 30;

  const totalPrice = product.priceInCents + addonPrice;
  // Vast producttarief (bijv. e-boek 6%) heeft voorrang op het landtarief, behalve
  // bij een zakelijke aankoop (reverse charge = 0%, die blijft via calculateVat lopen).
  const vast = (product as any).btwTariefProcent;
  const vat =
    !isBusiness && typeof vast === "number"
      ? vatFromRate(totalPrice, vast)
      : calculateVat(totalPrice, effectiveCountry);
  const invoiceNumber = generateInvoiceNumber();

  const paymentIntent = await stripe.paymentIntents.create({
    amount: totalPrice,
    currency: "eur",
    metadata: {
      slug,
      productName: product.name,
      subscriptionType: product.subscriptionType,
      email: "",
      name: "",
      ...(veiligVerliesType && { verlies_type: veiligVerliesType }),
      invoice_number: invoiceNumber,
      country_code: normalizedCountry,
      vat_rate: String(vat.vatRate),
      vat_amount_cents: String(vat.vatAmount),
      base_price_cents: String(vat.basePrice),
      ...(isBusiness && {
        is_business: "true",
        vat_number: vatNumber.trim(),
      }),
      ...(addonType && {
        addon: addonType,
        addon_access_days: String(addonAccessDays),
      }),
      ...(veiligeGedenkplekSlug && { gedenkplek_slug: veiligeGedenkplekSlug }),
    },
  });

  // "Checkout bereikt" loggen (server-side = niet door de browser te blokkeren).
  // Fire-and-forget: mag de betaalflow nooit ophouden of laten falen.
  if (typeof source === "string" && source) {
    convex
      .mutation(api.siteAnalytics.trackCheckoutReach, {
        source,
        slug,
        sessionId: typeof sessionId === "string" ? sessionId : "",
      })
      .catch(() => {});
  }

  return NextResponse.json({ clientSecret: paymentIntent.client_secret, invoiceNumber });
}
