import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";
import { Resend } from "resend";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

/**
 * Vraag een oplopend factuurnummer op (per jaar, bijv. "2026-0001"), toegekend bij
 * de betaling. Idempotent per betaling. Lukt Convex even niet, dan val terug op het
 * meegegeven nummer, zodat de factuur altijd een nummer heeft.
 */
async function volgFactuurnummer(paymentIntentId: string, fallback: string): Promise<string> {
  try {
    return await convex.mutation(api.facturen.wijsFactuurnummerToe, {
      webhookSecret: (process.env.STRIPE_INTERNAL_SECRET ?? process.env.KENNISSHOP_WEBHOOK_SECRET)!,
      paymentIntentId,
    });
  } catch {
    return fallback;
  }
}

async function buildInvoicePdf({
  invoiceNr, date, customerName, customerEmail, productName, totalInclBtw,
  vatRate, vatAmountCents, basePriceCents, isBusiness, customerVatNumber,
}: {
  invoiceNr: string; date: string; customerName: string; customerEmail: string;
  productName: string; totalInclBtw: number;
  vatRate?: number; vatAmountCents?: number; basePriceCents?: number;
  isBusiness?: boolean; customerVatNumber?: string;
}): Promise<Uint8Array> {
  // Use VAT from metadata when available, fall back to 25% for old payments
  const effectiveVatRate = isBusiness ? 0 : (vatRate ?? 0.25);
  const exclBtw = basePriceCents != null ? basePriceCents / 100 : totalInclBtw / (1 + effectiveVatRate);
  const btwBedrag = vatAmountCents != null ? (isBusiness ? 0 : vatAmountCents / 100) : totalInclBtw - exclBtw;
  const fmt = (n: number) => `€ ${n.toFixed(2).replace(".", ",")}`;

  const doc = await PDFDocument.create();
  const page = doc.addPage([595, 842]); // A4
  const { width, height } = page.getSize();

  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontReg = await doc.embedFont(StandardFonts.Helvetica);

  const gray = rgb(0.6, 0.6, 0.6);
  const dark = rgb(0.11, 0.1, 0.09);
  const mid = rgb(0.47, 0.44, 0.42);
  const green = rgb(0.09, 0.64, 0.26);
  const line = rgb(0.91, 0.9, 0.89);

  const L = 56;
  const R = width - 56;

  // ── Header balk ──
  page.drawRectangle({ x: 0, y: height - 72, width, height: 72, color: rgb(0.96, 0.95, 0.94) });
  page.drawText("TalkToBenji", { x: L, y: height - 38, size: 15, font: fontBold, color: dark });
  page.drawText("onderdeel van LAAV", { x: L, y: height - 54, size: 9, font: fontReg, color: mid });

  // ── FACTUUR + VOLDAAN ──
  let y = height - 110;
  page.drawText("FACTUUR", { x: L, y, size: 8, font: fontBold, color: gray });
  page.drawRectangle({ x: R - 72, y: y - 4, width: 72, height: 18, color: rgb(0.86, 0.99, 0.87) });
  page.drawText("VOLDAAN", { x: R - 58, y: y + 1, size: 8, font: fontBold, color: green });

  y -= 20;
  page.drawText(invoiceNr, { x: L, y, size: 13, font: fontBold, color: dark });
  y -= 16;
  page.drawText(date, { x: L, y, size: 10, font: fontReg, color: mid });

  // ── Van / Aan ──
  y -= 36;
  page.drawText("VAN", { x: L, y, size: 8, font: fontBold, color: gray });
  page.drawText("AAN", { x: width / 2, y, size: 8, font: fontBold, color: gray });

  const vanLines = ["TalkToBenji", "contactmetien@talktobenji.com", "Hässleholm, 28192", "Zweden", "BTW: SE671123042201"];
  const aanLines: string[] = [customerName, customerEmail];
  if (customerVatNumber) aanLines.push(`Btw-nummer: ${customerVatNumber}`);

  y -= 16;
  for (const l of vanLines) {
    page.drawText(l, { x: L, y, size: 9.5, font: l === "TalkToBenji" ? fontBold : fontReg, color: dark });
    y -= 14;
  }
  let aanY = y + vanLines.length * 14 - 14;
  for (const l of aanLines) {
    page.drawText(l, { x: width / 2, y: aanY, size: 9.5, font: l === customerName ? fontBold : fontReg, color: dark });
    aanY -= 14;
  }

  // ── Divider ──
  y -= 16;
  page.drawLine({ start: { x: L, y }, end: { x: R, y }, thickness: 0.5, color: line });

  // ── Tabelheader ──
  y -= 20;
  page.drawText("OMSCHRIJVING", { x: L, y, size: 8, font: fontBold, color: gray });
  page.drawText("BEDRAG", { x: R - 60, y, size: 8, font: fontBold, color: gray });

  // ── Productregel ──
  y -= 20;
  page.drawText(productName, { x: L, y, size: 11, font: fontBold, color: dark });
  page.drawText(fmt(exclBtw), { x: R - 60, y, size: 11, font: fontReg, color: dark });

  // ── Divider ──
  y -= 20;
  page.drawLine({ start: { x: L, y }, end: { x: R, y }, thickness: 0.5, color: line });

  // ── Subtotaal / BTW / Totaal ──
  const col1 = R - 180;
  const col2 = R - 60;
  y -= 20;
  page.drawText("Subtotaal excl. btw", { x: col1, y, size: 9.5, font: fontReg, color: mid });
  page.drawText(fmt(exclBtw), { x: col2, y, size: 9.5, font: fontReg, color: mid });
  y -= 16;
  if (isBusiness) {
    page.drawText("BTW 0%", { x: col1, y, size: 9.5, font: fontReg, color: mid });
    page.drawText(fmt(0), { x: col2, y, size: 9.5, font: fontReg, color: mid });
    y -= 14;
    page.drawLine({ start: { x: col1, y }, end: { x: R, y }, thickness: 1, color: dark });
    y -= 16;
    page.drawText("Totaal", { x: col1, y, size: 11, font: fontBold, color: dark });
    page.drawText(fmt(exclBtw), { x: col2, y, size: 11, font: fontBold, color: dark });
  } else {
    const btwLabel = `BTW (${Math.round(effectiveVatRate * 100)}%)`;
    page.drawText(btwLabel, { x: col1, y, size: 9.5, font: fontReg, color: mid });
    page.drawText(fmt(btwBedrag), { x: col2, y, size: 9.5, font: fontReg, color: mid });
    y -= 14;
    page.drawLine({ start: { x: col1, y }, end: { x: R, y }, thickness: 1, color: dark });
    y -= 16;
    page.drawText("Totaal incl. btw", { x: col1, y, size: 11, font: fontBold, color: dark });
    page.drawText(fmt(totalInclBtw), { x: col2, y, size: 11, font: fontBold, color: dark });
  }

  // ── Reverse charge zin net boven Betaald-balk ──
  if (isBusiness) {
    y -= 24;
    page.drawText("BTW 0% – Btw verlegd volgens artikel 196 van Richtlijn 2006/112/EG", {
      x: L + 14, y, size: 8, font: fontReg, color: mid,
    });
  }

  // ── Betaald-balk ──
  y -= 28;
  page.drawRectangle({ x: L, y: y - 8, width: R - L, height: 28, color: rgb(0.96, 0.95, 0.94) });
  page.drawText(`Betaald via Stripe  -  ${date}`, { x: L + 14, y: y + 4, size: 9.5, font: fontBold, color: mid });

  // ── Footer ──
  page.drawLine({ start: { x: 0, y: 48 }, end: { x: width, y: 48 }, thickness: 0.5, color: line });
  page.drawText("Vragen? contactmetien@talktobenji.com", { x: L, y: 24, size: 8.5, font: fontReg, color: gray });

  return doc.save();
}


export async function POST(req: NextRequest) {
  if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Stripe niet geconfigureerd" }, { status: 500 });
  }
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2025-02-24.acacia" });
  const body = await req.text();
  const sig = req.headers.get("stripe-signature")!;

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (err: any) {
    return NextResponse.json({ error: `Webhook error: ${err.message}` }, { status: 400 });
  }

  // Idempotentie: Stripe kan eenzelfde event vaker afleveren. Verwerk elk event maar
  // één keer (voorkomt dubbele cadeaucodes, mails en verkoopmeldingen). Faalt de check
  // (bijv. Convex tijdelijk onbereikbaar), dan gaan we door: liever een zeldzame dubbele
  // dan een gemiste verwerking.
  try {
    const { alreadyProcessed } = await convex.mutation(api.stripeEvents.markProcessed, {
      webhookSecret: (process.env.STRIPE_INTERNAL_SECRET ?? process.env.KENNISSHOP_WEBHOOK_SECRET)!,
      eventId: event.id,
    });
    if (alreadyProcessed) {
      return NextResponse.json({ received: true, duplicate: true });
    }
  } catch (err: any) {
    console.error("[Stripe webhook] idempotentie-check mislukt, ga toch door:", err?.message);
  }

  if (event.type === "payment_intent.succeeded") {
    const pi = event.data.object as Stripe.PaymentIntent;

    // Betaling geslaagd: de checkout-poging afsluiten, anders zou er alsnog een
    // "je bestelling is niet afgerond"-herinnering uitgaan.
    try {
      await convex.mutation(api.checkoutHerstel.markeerBetaald, {
        webhookSecret: (process.env.STRIPE_INTERNAL_SECRET ?? process.env.KENNISSHOP_WEBHOOK_SECRET)!,
        paymentIntentId: pi.id,
      });
    } catch (err: any) {
      console.error("[Stripe webhook] checkout-poging afsluiten mislukt:", err?.message);
    }

    const {
      email, name, subscriptionType, slug, productName, optIn,
      isGift, recipientEmail, recipientName, personalMessage, deliveryMethod, scheduledSendDate,
      giftBillingPeriod, giftAccessDays, giftLabel, addon,
      invoice_number: metaInvoiceNumber,
      vat_rate: metaVatRate, vat_amount_cents: metaVatAmountCents, base_price_cents: metaBasePriceCents,
      is_business: metaIsBusiness, vat_number: metaVatNumber,
    } = pi.metadata;
    const isBusiness = metaIsBusiness === "true";
    const vatRate = metaVatRate ? parseFloat(metaVatRate) : undefined;
    const vatAmountCents = metaVatAmountCents ? parseInt(metaVatAmountCents, 10) : undefined;
    const basePriceCents = metaBasePriceCents ? parseInt(metaBasePriceCents, 10) : undefined;

    // ── Troostplek (gedenkplek): jaarbetaling ──
    // Geïsoleerd en vóór de abonnement/Niet Alleen-logica: een Troostplek-betaling
    // houdt alleen díe ene plek een jaar online en verleent verder geen toegang.
    const gedenkplekSlug = pi.metadata.gedenkplek_slug;
    if (gedenkplekSlug) {
      try {
        await convex.mutation(api.gedenkplekken.verlengBetaling, {
          webhookSecret: (process.env.STRIPE_INTERNAL_SECRET ?? process.env.KENNISSHOP_WEBHOOK_SECRET)!,
          slug: gedenkplekSlug,
          dagen: 365,
        });
      } catch (err: any) {
        console.error("[Troostplek] verlengen mislukt:", err?.message);
      }

      // Bevestiging + factuur naar de koper (zelfde factuur-plumbing als elders).
      if (email && process.env.RESEND_API_KEY) {
        try {
          const resend = new Resend(process.env.RESEND_API_KEY);
          const invoiceNr = await volgFactuurnummer(pi.id, metaInvoiceNumber || `TTB-${new Date().getFullYear()}-${pi.id.slice(-6).toUpperCase()}`);
          const date = new Date().toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" });
          const totalInclBtw = pi.amount / 100;
          const omschrijving = productName || "Troostplek (1 jaar online)";
          const voornaam = (name || email).split(" ")[0];
          const plekUrl = `https://www.talktobenji.com/${gedenkplekSlug}`;

          let attachments: { filename: string; content: string }[] = [];
          try {
            const pdfBytes = await buildInvoicePdf({
              invoiceNr, date, customerName: name || email, customerEmail: email,
              productName: omschrijving, totalInclBtw, vatRate, vatAmountCents, basePriceCents,
              isBusiness, customerVatNumber: metaVatNumber,
            });
            attachments = [{ filename: `${invoiceNr}.pdf`, content: Buffer.from(pdfBytes).toString("base64") }];
          } catch (pdfErr: any) {
            console.error("[PDF] Troostplek-factuur mislukt:", pdfErr?.message);
          }

          await resend.emails.send({
            from: "Talk To Benji <noreply@talktobenji.com>",
            to: email,
            subject: "Je Troostplek staat een jaar online",
            html: `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;color:#2d3748;background:#fdf9f4;padding:32px 24px;">
              <p style="font-size:16px;margin-bottom:8px;">Hi ${voornaam},</p>
              <p style="font-size:15px;line-height:1.8;color:#4a5568;">Dankjewel. De Troostplek blijft nu een jaar online, zodat jij en de mensen om je heen er herinneringen kunnen blijven delen.</p>
              <div style="margin:24px 0;">
                <a href="${plekUrl}" style="background-color:#6d84a8;color:white;padding:13px 26px;border-radius:10px;text-decoration:none;font-size:15px;font-weight:600;display:inline-block;">Naar de plek</a>
              </div>
              <p style="font-size:15px;line-height:1.8;color:#4a5568;">Tegen het einde van het jaar krijg je van ons een seintje. Je kunt dan verlengen, of de plek downloaden en verwijderen. Je hoeft nu niets te doen.</p>
              <p style="font-size:13px;color:#a0aec0;margin-top:24px;">Je factuur (${invoiceNr}) vind je als bijlage bij deze e-mail.</p>
              <p style="font-size:14px;color:#718096;">Vragen? Stuur een mail naar <a href="mailto:contactmetien@talktobenji.com" style="color:#6d84a8;">contactmetien@talktobenji.com</a>.</p>
            </div>`,
            ...(attachments.length > 0 && { attachments }),
          });
        } catch (err: any) {
          console.error("[Resend] Troostplek-bevestiging mislukt:", err?.message);
        }
      }

      // Admin-notificatie bij een Troostplek-verkoop.
      const adminTroost = process.env.ADMIN_NOTIFICATION_EMAIL;
      if (adminTroost && process.env.RESEND_API_KEY) {
        const resend = new Resend(process.env.RESEND_API_KEY);
        const bedrag = `€ ${(pi.amount / 100).toFixed(2).replace(".", ",")}`;
        await resend.emails.send({
          from: "TalkToBenji <noreply@talktobenji.com>",
          to: adminTroost,
          subject: `💐 Troostplek verlengd: ${bedrag} — ${gedenkplekSlug}`,
          html: `<div style="font-family:system-ui,sans-serif;padding:24px;color:#2d3748;">
            <p style="font-size:16px;font-weight:700;margin:0 0 8px 0;">Troostplek een jaar verlengd</p>
            <p style="font-size:14px;margin:0;">Plek: <strong>${gedenkplekSlug}</strong> · ${bedrag} · ${name || "—"} &lt;${email || "—"}&gt;</p>
          </div>`,
        }).catch((err: any) => console.error("[Resend] Troostplek admin-notificatie mislukt:", err?.message));
      }

      return NextResponse.json({ received: true, gedenkplek: true });
    }

    // ── Cadeau-afhandeling ──
    if (isGift === "true" && email) {
      try {
        // Genereer unieke code
        const codeRaw = Math.random().toString(36).slice(2, 6).toUpperCase() +
                        Math.random().toString(36).slice(2, 6).toUpperCase();
        const code = `BENJI-${codeRaw.slice(0, 4)}-${codeRaw.slice(4, 8)}`;

        const product = slug
          ? await convex.query(api.checkoutProducts.getBySlug, { slug }).catch(() => null)
          : null;
        const subType: string = subscriptionType || "alles_in_1";

        // Als er een variant geselecteerd is gebruik die billing period; anders afleiden uit subscriptionType
        const billingPeriod: "monthly" | "quarterly" | "half_yearly" | "yearly" =
          (giftBillingPeriod === "monthly" || giftBillingPeriod === "quarterly" || giftBillingPeriod === "half_yearly" || giftBillingPeriod === "yearly")
            ? giftBillingPeriod
            : subType === "maand_toegang" ? "monthly"
            : subType === "kwartaal_toegang" ? "quarterly"
            : "yearly";

        // accessDays: variant heeft voorrang, daarna product, daarna default
        const accessDays =
          (giftAccessDays && parseInt(giftAccessDays, 10) > 0)
            ? parseInt(giftAccessDays, 10)
            : product?.accessDays ?? 365;

        const scheduledTs = scheduledSendDate ? parseInt(scheduledSendDate, 10) : undefined;
        const sendNow = !scheduledTs || scheduledTs <= Date.now();

        // Productnaam: gebruik giftLabel als er een variant is, anders productName
        const displayProductName = giftLabel
          ? `${productName || product?.name || "Talk To Benji"} — ${giftLabel}`
          : productName || product?.name || slug || "Talk To Benji";

        await convex.mutation(api.giftCodes.createGiftCode, {
          webhookSecret: (process.env.STRIPE_INTERNAL_SECRET ?? process.env.KENNISSHOP_WEBHOOK_SECRET)!,
          code,
          slug: slug || "",
          productName: displayProductName,
          subscriptionType: subType,
          billingPeriod,
          accessDays,
          pricePaid: pi.amount / 100,
          giverName: name || email,
          giverEmail: email,
          recipientEmail: recipientEmail || undefined,
          recipientName: recipientName || undefined,
          personalMessage: personalMessage || undefined,
          deliveryMethod: (deliveryMethod === "direct" ? "direct" : "manual") as "direct" | "manual",
          scheduledSendDate: scheduledTs,
          paymentIntentId: pi.id,
        });

        if (process.env.RESEND_API_KEY) {
          const resend = new Resend(process.env.RESEND_API_KEY);
          const giverVoornaam = (name || email).split(" ")[0];
          const displayProduct = displayProductName;

          // Haal admin-templates op (vallen terug op defaults als niet aangepast)
          const [tplGever, tplOntvanger] = await Promise.all([
            convex.query(api.emailTemplates.getTemplatePublic, { key: "gift_gever" }).catch(() => null),
            convex.query(api.emailTemplates.getTemplatePublic, { key: "gift_ontvanger" }).catch(() => null),
          ]);

          const buildBody = (text: string) =>
            text
              .split(/\n\n+/)
              .map((p) => `<p style="font-size:15px;line-height:1.8;color:#4a5568;">${p.replace(/\n/g, "<br/>")}</p>`)
              .join("");

          // ── Factuur voor gever ──
          const invoiceNr = await volgFactuurnummer(pi.id, metaInvoiceNumber || `TTB-${new Date().getFullYear()}-${pi.id.slice(-6).toUpperCase()}`);
          const invoiceDate = new Date().toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" });
          let attachments: { filename: string; content: string }[] = [];
          try {
            const pdfBytes = await buildInvoicePdf({
              invoiceNr, date: invoiceDate,
              customerName: name || email, customerEmail: email,
              productName: displayProduct, totalInclBtw: pi.amount / 100,
              vatRate, vatAmountCents, basePriceCents,
              isBusiness, customerVatNumber: metaVatNumber,
            });
            attachments = [{ filename: `${invoiceNr}.pdf`, content: Buffer.from(pdfBytes).toString("base64") }];
          } catch (pdfErr: any) {
            console.error("[PDF] Cadeau factuur mislukt:", pdfErr?.message);
          }

          // ── Mail aan gever: cadeaucode + factuur ──
          const geverSubject = (tplGever?.subject ?? "Je cadeaucode voor {product}")
            .replace("{product}", displayProduct).replace("{naam}", giverVoornaam);
          const geverAanhef = (tplGever?.aanhef ?? "Hi {naam},").replace("{naam}", giverVoornaam);
          const geverBody = (tplGever?.bodyText ?? "Bedankt voor je aankoop! Hieronder vind je de cadeaucode voor {product}.\n\nJe factuur vind je als bijlage.")
            .replace(/{product}/g, displayProduct).replace(/{naam}/g, giverVoornaam);

          const scheduledNote = scheduledTs && !sendNow
            ? `<p style="font-size:14px;color:#718096;margin-top:16px;">📅 De ontvanger-mail wordt verstuurd op <strong>${new Date(scheduledTs).toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</strong>.</p>`
            : "";

          await resend.emails.send({
            from: "Talk To Benji <noreply@talktobenji.com>",
            to: email,
            subject: geverSubject,
            html: `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;color:#2d3748;background:#fdf9f4;padding:32px 24px;">
              <p style="font-size:16px;margin-bottom:16px;">${geverAanhef}</p>
              ${buildBody(geverBody)}
              <div style="background:#fff;border:2px dashed #6d84a8;border-radius:12px;padding:20px 24px;margin:24px 0;text-align:center;">
                <p style="font-size:12px;color:#a0aec0;margin:0 0 6px 0;text-transform:uppercase;letter-spacing:0.1em;">Cadeaucode</p>
                <p style="font-size:28px;font-weight:700;color:#2d3748;letter-spacing:0.08em;margin:0;">${code}</p>
              </div>
              ${scheduledNote}
              <p style="font-size:13px;color:#a0aec0;margin-top:24px;">Je factuur (${invoiceNr}) vind je als bijlage.</p>
              <p style="font-size:14px;color:#718096;">Vragen? <a href="mailto:contactmetien@talktobenji.com" style="color:#6d84a8;">contactmetien@talktobenji.com</a></p>
            </div>`,
            ...(attachments.length > 0 && { attachments }),
          }).catch((err: any) => console.error("[Resend] Gever-cadeaumail mislukt:", err?.message));

          // ── Mail aan ontvanger: alleen bij direct + recipientEmail + sendNow ──
          if (deliveryMethod === "direct" && recipientEmail && sendNow) {
            const berichtHtml = personalMessage
              ? `<p style="background:#fff;border-left:3px solid #6d84a8;padding:12px 16px;border-radius:0 8px 8px 0;font-style:italic;color:#4a5568;margin:16px 0;">"${personalMessage}"</p>`
              : "";
            const ontvSubject = (tplOntvanger?.subject ?? "{gever} heeft iets voor je")
              .replace("{gever}", giverVoornaam).replace("{product}", displayProduct);
            const ontvAanhef = (tplOntvanger?.aanhef ?? "Hoi,");
            const ontvBody = (tplOntvanger?.bodyText ?? "{gever} heeft je een cadeau gegeven: toegang tot {product}.\n\n{bericht}\n\nWissel je code in en maak een gratis account aan.")
              .replace(/{gever}/g, giverVoornaam)
              .replace(/{product}/g, displayProduct)
              .replace(/{bericht}/g, personalMessage || "");

            await resend.emails.send({
              from: "Talk To Benji <noreply@talktobenji.com>",
              to: recipientEmail,
              subject: ontvSubject,
              html: `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;color:#2d3748;background:#fdf9f4;padding:32px 24px;">
                <p style="font-size:16px;margin-bottom:16px;">${ontvAanhef}</p>
                ${buildBody(ontvBody)}
                ${berichtHtml}
                <div style="background:#fff;border:2px dashed #6d84a8;border-radius:12px;padding:20px 24px;margin:24px 0;text-align:center;">
                  <p style="font-size:12px;color:#a0aec0;margin:0 0 6px 0;text-transform:uppercase;letter-spacing:0.1em;">Jouw cadeaucode</p>
                  <p style="font-size:28px;font-weight:700;color:#2d3748;letter-spacing:0.08em;margin:0;">${code}</p>
                </div>
                <div style="margin:20px 0;">
                  <a href="https://talktobenji.com/cadeau-inwisselen" style="background:#6d84a8;color:#fff;padding:13px 26px;border-radius:10px;text-decoration:none;font-size:15px;font-weight:600;display:inline-block;">${tplOntvanger?.buttonText ?? "Cadeau inwisselen"}</a>
                </div>
                <p style="font-size:14px;color:#718096;margin-top:24px;">Vragen? <a href="mailto:contactmetien@talktobenji.com" style="color:#6d84a8;">contactmetien@talktobenji.com</a></p>
              </div>`,
            }).catch((err: any) => console.error("[Resend] Ontvanger-cadeaumail mislukt:", err?.message));
          }
        }
      } catch (err: any) {
        console.error("[Cadeau] Fout bij verwerken gift:", err?.message);
      }
      return NextResponse.json({ received: true });
    }

    if (email) {
      // Product ophalen op basis van slug (bevat verliesType en bevestigingsmail)
      const product = slug
        ? await convex.query(api.checkoutProducts.getBySlug, { slug }).catch(() => null)
        : null;

      try {
        const subType: string = subscriptionType || "alles_in_1";
        const accessDays = product?.accessDays ?? 365;
        // billingPeriod op basis van looptijd, niet producttype — voorkomt verkeerde renewal-email timing
        const billingPeriod =
          subType === "maand_toegang" ? "monthly" :
          subType === "kwartaal_toegang" ? "quarterly" :
          subType === "halfjaar_toegang" ? "half_yearly" :
          accessDays <= 35 ? "monthly" :
          accessDays <= 100 ? "quarterly" :
          accessDays <= 200 ? "half_yearly" :
          "yearly";

        // Activatie proberen (stille fout als nog geen account)
        try {
          await convex.mutation(api.subscriptions.activateSubscriptionByEmail, {
            webhookSecret: (process.env.STRIPE_INTERNAL_SECRET ?? process.env.KENNISSHOP_WEBHOOK_SECRET)!,
            email,
            subscriptionType: subType,
            billingPeriod,
            accessDays,
            pricePaid: pi.amount / 100,
            paymentProvider: "stripe",
            externalSubscriptionId: pi.id,
          });
        } catch {
          // Geen account — activatie volgt na registratie
        }

        // Niet Alleen profiel aanmaken:
        // - nieuw systeem: product heeft verliesType ingesteld in admin
        // - fallback: algemeen niet-alleen product (geen verliesType, klant kiest zelf tijdens onboarding)
        const isNietAlleen = !!product?.verliesType || subscriptionType === "niet_alleen";
        if (isNietAlleen) {
          // Verliestype: eerst van het product, anders uit de LP-link (?type= → metadata).
          // Zo start de reeks meteen bij een algemene NA-checkout zonder vaste mailreeks.
          const verliesTypeFinal = product?.verliesType || pi.metadata.verlies_type || undefined;
          try {
            await convex.mutation(api.nietAlleen.activateNietAlleenDirect, {
              webhookSecret: (process.env.STRIPE_INTERNAL_SECRET ?? process.env.KENNISSHOP_WEBHOOK_SECRET)!,
              email,
              naam: name || email,
              verliesType: verliesTypeFinal, // undefined = klant kiest zelf op welkom
            });
          } catch (err: any) {
            console.error("[Convex] Niet Alleen profiel aanmaken mislukt:", err?.message);
          }

          // 30 dagen Benji cadeau bij Niet Alleen: los venster dat vanzelf verloopt.
          // Zoekt op e-mail, dus vindt ook het wachtwoordloze EH-trial-account.
          try {
            await convex.mutation(api.subscriptions.grantBenjiVenster, {
              webhookSecret: (process.env.STRIPE_INTERNAL_SECRET ?? process.env.KENNISSHOP_WEBHOOK_SECRET)!,
              email,
              days: 30,
            });
          } catch (err: any) {
            console.error("[Convex] Benji-venster bij NA-aankoop mislukt:", err?.message);
          }
        }

        // Addon: chat-toegang verlenen (benji_access of legacy benji_30)
        const addonAccessDays = pi.metadata.addon_access_days ? parseInt(pi.metadata.addon_access_days, 10) : 30;
        if (addon === "benji_access" || addon === "benji_30") {
          let addonActivated = false;
          try {
            await convex.mutation(api.subscriptions.activateSubscriptionByEmail, {
              webhookSecret: (process.env.STRIPE_INTERNAL_SECRET ?? process.env.KENNISSHOP_WEBHOOK_SECRET)!,
              email,
              subscriptionType: "alles_in_1",
              billingPeriod: addonAccessDays <= 35 ? "monthly" : addonAccessDays <= 100 ? "quarterly" : "yearly",
              accessDays: addonAccessDays,
              pricePaid: 0,
              paymentProvider: "stripe",
              externalSubscriptionId: `${pi.id}_addon`,
            });
            addonActivated = true;
          } catch {
            // Geen account nog — sla op als pending, activeert bij registratie
          }
          if (!addonActivated) {
            try {
              await convex.mutation(api.nietAlleen.setPendingAddon, {
                webhookSecret: (process.env.STRIPE_INTERNAL_SECRET ?? process.env.KENNISSHOP_WEBHOOK_SECRET)!,
                email,
                addonType: "benji_access",
                accessDays: addonAccessDays,
              });
            } catch (err: any) {
              console.error("[Convex] setPendingAddon mislukt:", err?.message);
            }
          }
        }
      } catch (err: any) {
        console.error("[Stripe webhook] fout:", err?.message);
      }

      // Welkomstmail direct via Resend (geen Convex nodig)
      const isNietAlleenMail = !!(product?.verliesType || subscriptionType === "niet_alleen");
      if (isNietAlleenMail && process.env.RESEND_API_KEY) {
        try {
          const resend = new Resend(process.env.RESEND_API_KEY);
          const voornaam = (name || email).split(" ")[0];
          await resend.emails.send({
            from: "Niet Alleen <noreply@talktobenji.com>",
            to: email,
            subject: "Welkom bij Niet Alleen",
            html: `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;color:#2d3748;background:#fdf9f4;padding:32px 24px;">
              <p style="font-size:16px;margin-bottom:8px;">Hi ${voornaam},</p>
              <p style="font-size:15px;line-height:1.8;color:#4a5568;">Fijn dat je er bent. De komende 8 weken lopen we samen met je mee, stap voor stap.</p>
              <p style="font-size:15px;line-height:1.8;color:#4a5568;">Om de dag ontvang je een kleine vraag van Benji. Geen druk, geen goed of fout. Gewoon ruimte voor wat er in je leeft.</p>
              <div style="margin:28px 0;">
                <a href="https://talktobenji.com/niet-alleen/welkom" style="background-color:#6d84a8;color:white;padding:13px 26px;border-radius:10px;text-decoration:none;font-size:15px;font-weight:600;display:inline-block;">Vandaag beginnen</a>
              </div>
              <p style="font-size:13px;color:#a0aec0;margin-bottom:20px;">Niet Alleen is een programma van Talk To Benji.</p>
              <table cellpadding="0" cellspacing="0" border="0"><tr>
                <td style="padding-right:14px;vertical-align:middle;"><img src="https://talktobenji.com/images/ien-founder.png" alt="Ien" width="52" height="52" style="border-radius:50%;display:block;" /></td>
                <td style="vertical-align:middle;"><p style="font-size:15px;font-weight:600;color:#2d3748;margin:0;">Ien</p><p style="font-size:13px;color:#718096;margin:3px 0 0 0;">Founder van Talk To Benji</p></td>
              </tr></table>
              <p style="font-size:13px;color:#a0aec0;margin-top:16px;">Vragen? Stuur een mail naar <a href="mailto:contactmetien@talktobenji.com" style="color:#6d84a8;">contactmetien@talktobenji.com</a>.</p>
            </div>`,
          });
        } catch (err: any) {
          console.error("[Resend] Welkomstmail mislukt:", err?.message);
        }
      }

      // Nieuwsbrief-opt-in bewaren in het eigen systeem (niet meer MailerLite),
      // alleen als de koper in de checkout opt-in heeft gegeven.
      if (optIn === "true") {
        await convex
          .mutation(api.nieuwsbrief.registreerOptin, {
            email,
            naam: name || undefined,
            bron: "checkout",
          })
          .catch((err: any) => console.error("[webhook] opt-in opslaan mislukt:", err?.message));
      }

      // Koopt iemand die in de evergreen funnel zit? Dan meteen uit de funnel halen
      // (status "koper"), zodat er geen verkoopmails meer gaan. De cron controleert
      // dit ook nog eens vlak voor verzending, dit is de directe uitstroom.
      if (email) {
        await convex
          .mutation(api.evergreen.markeerKoper, { email })
          .catch((err: any) => console.error("[webhook] markeerKoper mislukt:", err?.message));
      }

      // Bevestigingsmail + factuur
      if (process.env.RESEND_API_KEY) {
        try {
          const resend = new Resend(process.env.RESEND_API_KEY);
          const invoiceNr = await volgFactuurnummer(pi.id, metaInvoiceNumber || `TTB-${new Date().getFullYear()}-${pi.id.slice(-6).toUpperCase()}`);
          const date = new Date().toLocaleDateString("nl-NL", {
            day: "numeric", month: "long", year: "numeric",
          });
          const totalInclBtw = pi.amount / 100;
          const omschrijving = productName || (slug ? slug.replace(/-/g, " ") : "Aankoop");
          const voornaam = (name || email).split(" ")[0];

          // Bouw PDF
          let attachments: { filename: string; content: string }[] = [];
          try {
            const pdfBytes = await buildInvoicePdf({
              invoiceNr, date,
              customerName: name || email,
              customerEmail: email,
              productName: omschrijving,
              totalInclBtw,
              vatRate, vatAmountCents, basePriceCents,
              isBusiness, customerVatNumber: metaVatNumber,
            });
            attachments = [{ filename: `${invoiceNr}.pdf`, content: Buffer.from(pdfBytes).toString("base64") }];
          } catch (pdfErr: any) {
            console.error("[PDF] Generatie mislukt, email zonder bijlage:", pdfErr?.message);
          }

          if (product?.followUpEmailSubject && product?.followUpEmailBody) {
            // Bevestigingsmail + factuur als bijlage in één e-mail
            const toHtml = (text: string) =>
              text
                .replace(/\[([^\]]+)\]\((https?:\/\/[^\)]+)\)/g, '<a href="$2" style="color:#6d84a8;">$1</a>')
                .replace(/\n/g, "<br/>");
            const bodyHtml = product.followUpEmailBody
              .replace(/{naam}/g, voornaam)
              .split("\n\n")
              .map((p: string) => `<p style="font-size:15px;line-height:1.8;color:#4a5568;">${toHtml(p)}</p>`)
              .join("");
            await resend.emails.send({
              from: "Talk To Benji <noreply@talktobenji.com>",
              to: email,
              subject: product.followUpEmailSubject.replace("{naam}", voornaam),
              html: `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;color:#2d3748;background:#fdf9f4;padding:32px 24px;">
                ${bodyHtml}
                <div style="height:40px;"></div>
                <hr style="border:none;border-top:1px solid #e8e4e0;margin:0 0 20px 0;" />
                <p style="font-size:13px;color:#a0aec0;margin:0 0 8px 0;">Je factuur (${invoiceNr}) vind je als bijlage bij deze e-mail.</p>
                <p style="font-size:14px;color:#718096;">Vragen? Stuur een mail naar <a href="mailto:contactmetien@talktobenji.com" style="color:#6d84a8;">contactmetien@talktobenji.com</a>.</p>
              </div>`,
              ...(attachments.length > 0 && { attachments }),
            });
          } else {
            // Geen bevestigingsmail ingesteld — stuur alleen de factuur
            await resend.emails.send({
              from: "Talk To Benji <noreply@talktobenji.com>",
              to: email,
              subject: `Factuur ${invoiceNr} – ${omschrijving}`,
              html: `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;color:#44403c;padding:32px 24px;">
                <p style="font-size:15px;line-height:1.7;">Hi ${voornaam},</p>
                <p style="font-size:15px;line-height:1.7;">Hierbij je factuur voor <strong>${omschrijving}</strong>. Je vindt de factuur als bijlage bij deze e-mail.</p>
                <p style="font-size:14px;color:#78716c;">Vragen? Stuur een mail naar <a href="mailto:contactmetien@talktobenji.com" style="color:#6d84a8;">contactmetien@talktobenji.com</a>.</p>
              </div>`,
              ...(attachments.length > 0 && { attachments }),
            });
          }
        } catch (err: any) {
          console.error("[Resend] E-mail versturen mislukt:", err?.message);
        }
      }

      // Admin-notificatie bij elke echte verkoop
      const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL;
      if (adminEmail && process.env.RESEND_API_KEY) {
        const resend = new Resend(process.env.RESEND_API_KEY);
        const bedrag = `€ ${(pi.amount / 100).toFixed(2).replace(".", ",")}`;
        const product = slug ? await convex.query(api.checkoutProducts.getBySlug, { slug }).catch(() => null) : null;
        const productLabel = product?.name ?? productName ?? slug ?? "onbekend product";
        await resend.emails.send({
          from: "TalkToBenji <noreply@talktobenji.com>",
          to: adminEmail,
          subject: `💰 Nieuwe verkoop: ${bedrag} — ${productLabel}`,
          html: `<div style="font-family:system-ui,sans-serif;padding:24px;color:#2d3748;">
            <p style="font-size:18px;font-weight:700;margin:0 0 12px 0;">Nieuwe verkoop ontvangen</p>
            <table style="font-size:14px;border-collapse:collapse;">
              <tr><td style="color:#718096;padding:3px 12px 3px 0;">Bedrag</td><td style="font-weight:600;">${bedrag}</td></tr>
              <tr><td style="color:#718096;padding:3px 12px 3px 0;">Product</td><td>${productLabel}</td></tr>
              <tr><td style="color:#718096;padding:3px 12px 3px 0;">Klant</td><td>${name || "—"} &lt;${email}&gt;</td></tr>
              <tr><td style="color:#718096;padding:3px 12px 3px 0;">Tijdstip</td><td>${new Date().toLocaleString("nl-NL", { timeZone: "Europe/Amsterdam" })}</td></tr>
            </table>
          </div>`,
        }).catch((err: any) => console.error("[Resend] Admin-notificatie mislukt:", err?.message));
      }
    }
  }

  return NextResponse.json({ received: true });
}
