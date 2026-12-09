/**
 * Email verzending via Resend
 */
import { internalAction, action } from "./_generated/server";
import { internal, api } from "./_generated/api";
import { checkAdmin } from "./adminAuth";
import { v } from "convex/values";

const ADMIN_EMAIL = process.env.ADMIN_EXEMPT_EMAIL ?? "";
import { DEFAULT_TEMPLATES } from "./emailTemplates";

const FROM = "Talk To Benji <noreply@talktobenji.com>";

async function sendEmail(args: {
  to: string;
  subject: string;
  html: string;
  apiKey: string;
}) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${args.apiKey}`,
    },
    body: JSON.stringify({
      from: FROM,
      to: [args.to],
      subject: args.subject,
      html: args.html,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Email verzenden mislukt: ${error}`);
  }

  return await response.json();
}

function buildEmailHtml(name: string, bodyText: string, opts?: {
  aanhef?: string;
  buttonText?: string;
  buttonUrl?: string;
  upsellText?: string;
  upsellUrl?: string;
}): string {
  const aanhef = (opts?.aanhef ?? "Lieve {naam},").replace("{naam}", name);
  const buttonText = opts?.buttonText ?? "Kies wat bij je past";
  const buttonUrl = opts?.buttonUrl ?? "https://www.talktobenji.com/lp/prijzen";

  const paragraphsHtml = bodyText
    .replace(/\{naam\}/g, name)
    .split(/\n\n+/)
    .map((p) => `<p style="font-size: 15px; line-height: 1.7; color: #4a5568; font-family: system-ui, -apple-system, sans-serif;">${p.replace(/\n/g, "<br/>")}</p>`)
    .join("\n");

  return `
    <div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; color: #2d3748; background: #fdf9f4; padding: 32px 24px;">
      <p style="font-size: 16px; margin-bottom: 16px; font-family: system-ui, -apple-system, sans-serif;">${aanhef}</p>
      ${paragraphsHtml}
      <div style="margin: 32px 0 0 0;">
        <a href="${buttonUrl}"
           style="background-color: #6d84a8; color: white; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-size: 15px; font-weight: 600; display: inline-block; font-family: system-ui, -apple-system, sans-serif;">
          ${buttonText}
        </a>
        ${opts?.upsellText && opts?.upsellUrl ? `
        <p style="margin: 14px 0 24px 0; font-size: 13px; color: #9a9088; font-family: system-ui, -apple-system, sans-serif;">
          Of kies voor meer rust:
          <a href="${opts.upsellUrl}" style="color: #6d84a8; text-decoration: underline;">${opts.upsellText} →</a>
        </p>` : '<div style="margin-bottom: 32px;"></div>'}
      </div>
      <p style="font-size: 15px; margin-top: 24px; color: #4a5568; font-family: system-ui, -apple-system, sans-serif;">Met warme groet,</p>
      <table cellpadding="0" cellspacing="0" border="0" style="margin-top: 12px;">
        <tr>
          <td style="padding-right: 14px; vertical-align: middle;">
            <img src="https://talktobenji.com/images/ien-founder.png" alt="Ien" width="56" height="56" style="border-radius: 50%; display: block; width: 56px; height: 56px; object-fit: cover;" />
          </td>
          <td style="vertical-align: middle;">
            <p style="font-size: 15px; font-weight: 600; color: #2d3748; margin: 0; padding: 0; font-family: system-ui, -apple-system, sans-serif;">Ien</p>
            <p style="font-size: 13px; color: #718096; margin: 3px 0 0 0; padding: 0; font-family: system-ui, -apple-system, sans-serif;">Founder van Talk To Benji</p>
          </td>
        </tr>
      </table>
      <p style="font-size: 12px; color: #a0aec0; margin-top: 28px; border-top: 1px solid #e2e8f0; padding-top: 16px; font-family: system-ui, -apple-system, sans-serif;">
        Vragen? Stuur een mail naar <a href="mailto:contactmetien@talktobenji.com" style="color: #6d84a8;">contactmetien@talktobenji.com</a>
      </p>
    </div>
  `;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Seintje aan de maker van een gedenkplek als iemand een herinnering achterlaat.
 * Neutrale, warme toon — geen funnel/aanbod. Link opent de plek in beheer-stand.
 */
export const sendGedenkSeintje = internalAction({
  args: {
    naar: v.string(),
    plekNaam: v.string(),
    slug: v.string(),
    beheertoken: v.string(),
    vanWie: v.string(),
    tekst: v.string(),
  },
  handler: async (ctx, args) => {
    const RESEND_API_KEY = process.env.RESEND_API_KEY;
    if (!RESEND_API_KEY) throw new Error("RESEND_API_KEY niet geconfigureerd");

    const beheerUrl = `https://www.talktobenji.com/${args.slug}?sleutel=${args.beheertoken}`;
    const naam = escapeHtml(args.vanWie.trim() || "Iemand");
    const kort =
      args.tekst.length > 220 ? args.tekst.slice(0, 220).trimEnd() + "…" : args.tekst;
    const tekst = escapeHtml(kort).replace(/\n/g, "<br/>");
    const plekNaam = escapeHtml(args.plekNaam);

    const html = `
      <div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; color: #2d3748; background: #faf7f2; padding: 32px 26px; border-radius: 16px;">
        <p style="font-size: 16px; line-height: 1.7; margin: 0 0 4px;">Er is een nieuwe herinnering achtergelaten op de gedenkplek voor <strong>${plekNaam}</strong>.</p>
        <div style="background: #ffffff; border: 1px solid #eee7dc; border-radius: 12px; padding: 16px 18px; margin: 20px 0;">
          <p style="margin: 0 0 6px; font-weight: 600; font-size: 14px; color: #4a5568;">${naam}</p>
          <p style="margin: 0; font-size: 14px; line-height: 1.7; color: #5a6472;">${tekst}</p>
        </div>
        <p style="font-size: 15px; line-height: 1.7; margin: 0 0 4px;">Jij bepaalt of 'm geplaatst wordt. Niemand anders ziet een herinnering voordat jij die goedkeurt.</p>
        <div style="margin: 24px 0 8px;">
          <a href="${beheerUrl}" style="background-color: #6aa9d6; color: #ffffff; padding: 13px 28px; border-radius: 10px; text-decoration: none; font-size: 15px; font-weight: 600; display: inline-block;">Bekijken en goedkeuren</a>
        </div>
        <p style="font-size: 12px; color: #a7a097; margin-top: 26px; border-top: 1px solid #ece5d9; padding-top: 16px; line-height: 1.6;">Je krijgt dit berichtje omdat je deze gedenkplek hebt gemaakt op Talk To Benji. Bewaar deze mail: met de knop hierboven kom je altijd in je beheer-stand.</p>
      </div>
    `;

    await sendEmail({
      to: args.naar,
      subject: `Een nieuwe herinnering voor ${args.plekNaam}`,
      html,
      apiKey: RESEND_API_KEY,
    });
  },
});

export const sendGedenkWelkom = internalAction({
  args: {
    naar: v.string(),
    plekNaam: v.string(),
    slug: v.string(),
    beheertoken: v.string(),
    vanaf: v.optional(v.string()),
    tot: v.optional(v.string()),
    herinnering: v.optional(v.string()),
    fotoStorageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    const RESEND_API_KEY = process.env.RESEND_API_KEY;
    if (!RESEND_API_KEY) throw new Error("RESEND_API_KEY niet geconfigureerd");

    const beheerUrl = `https://www.talktobenji.com/${args.slug}?sleutel=${args.beheertoken}`;
    const plekNaam = escapeHtml(args.plekNaam);

    // Voorbeeld-kaartje van de plek (foto rond bovenaan, dan naam, jaren, herinnering).
    const fotoUrl = args.fotoStorageId
      ? await ctx.storage.getUrl(args.fotoStorageId)
      : null;
    const jaren = [args.vanaf, args.tot].filter(Boolean).join(" · ");
    const herinnering = args.herinnering?.trim();
    const kaartje = `
        <div style="background: #f3f8fc; border: 1px solid #e6eef6; border-radius: 16px; padding: 26px 22px; margin: 22px 0; text-align: center;">
          ${
            fotoUrl
              ? `<img src="${fotoUrl}" alt="" width="116" height="116" style="width: 116px; height: 116px; border-radius: 50%; object-fit: cover; border: 4px solid #ffffff; box-shadow: 0 2px 12px rgba(0,0,0,0.08);" />`
              : ""
          }
          <p style="font-family: 'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif; font-size: 22px; color: #2d3748; margin: ${fotoUrl ? "14px" : "0"} 0 2px;">${plekNaam}</p>
          ${jaren ? `<p style="font-size: 12px; letter-spacing: 2px; color: #a0aec0; margin: 0 0 14px;">${escapeHtml(jaren)}</p>` : ""}
          ${herinnering ? `<p style="font-style: italic; font-size: 14px; line-height: 1.7; color: #4a5568; margin: ${jaren ? "0" : "12px"} 0 0;">${escapeHtml(herinnering)}</p>` : ""}
        </div>`;

    const html = `
      <div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; color: #2d3748; background: #faf7f2; padding: 32px 26px; border-radius: 16px;">
        <p style="font-size: 16px; line-height: 1.7; margin: 0 0 4px;">De Troostplek voor <strong>${plekNaam}</strong> staat klaar.</p>
        <p style="font-size: 15px; line-height: 1.7; margin: 0 0 4px;">Hij is nu alleen voor jou. Neem rustig de tijd om 'm te vullen met foto's en lieve herinneringen. Wanneer je eraan toe bent, deel je 'm met wie je wilt.</p>
        ${kaartje}
        <div style="margin: 24px 0 8px;">
          <a href="${beheerUrl}" style="background-color: #6aa9d6; color: #ffffff; padding: 13px 28px; border-radius: 10px; text-decoration: none; font-size: 15px; font-weight: 600; display: inline-block;">Bekijk je Troostplek</a>
        </div>
        <div style="background: #ffffff; border: 1px solid #eee7dc; border-radius: 12px; padding: 16px 18px; margin: 20px 0;">
          <p style="margin: 0 0 6px; font-weight: 600; font-size: 14px; color: #4a5568;">Jouw beheer-link (bewaar deze goed)</p>
          <p style="margin: 0 0 10px; font-size: 14px; line-height: 1.6; color: #5a6472; word-break: break-all;">${beheerUrl}</p>
          <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #8a8178;">Hiermee kom je altijd bij je plek om 'm te vullen, te bekijken en te beheren, ook op een ander apparaat.</p>
        </div>
        <p style="font-size: 14px; line-height: 1.7; margin: 20px 0 0; color: #5a6472;">Je hoeft nu niets te doen.</p>
        <p style="font-size: 12px; color: #a7a097; margin-top: 26px; border-top: 1px solid #ece5d9; padding-top: 16px; line-height: 1.6;">Je krijgt deze mail omdat je deze Troostplek hebt gemaakt op Talk To Benji.</p>
      </div>
    `;

    await sendEmail({
      to: args.naar,
      subject: `De Troostplek voor ${args.plekNaam} staat klaar`,
      html,
      apiKey: RESEND_API_KEY,
    });
  },
});

export const sendTrialDayFiveReminder = internalAction({
  args: {
    email: v.string(),
    name: v.string(),
    expiresAt: v.number(),
  },
  handler: async (ctx, args) => {
    const RESEND_API_KEY = process.env.RESEND_API_KEY;
    if (!RESEND_API_KEY) throw new Error("RESEND_API_KEY niet geconfigureerd");

    const template = await ctx.runQuery(internal.emailTemplates.getTemplateInternal, { key: "trial_day5" });
    const def = DEFAULT_TEMPLATES.trial_day5;
    await sendEmail({
      to: args.email,
      subject: template?.subject ?? def.subject,
      html: buildEmailHtml(args.name, template?.bodyText ?? def.bodyText, {
        aanhef: template?.aanhef ?? def.aanhef,
        buttonText: template?.buttonText ?? def.buttonText,
        buttonUrl: template?.buttonUrl ?? def.buttonUrl,
      }),
      apiKey: RESEND_API_KEY,
    });
  },
});

export const sendTrialDaySevenReminder = internalAction({
  args: { email: v.string(), name: v.string(), expiresAt: v.number() },
  handler: async (ctx, args) => {
    const RESEND_API_KEY = process.env.RESEND_API_KEY;
    if (!RESEND_API_KEY) throw new Error("RESEND_API_KEY niet geconfigureerd");

    const template = await ctx.runQuery(internal.emailTemplates.getTemplateInternal, { key: "trial_day7" });
    const def = DEFAULT_TEMPLATES.trial_day7;
    await sendEmail({
      to: args.email,
      subject: template?.subject ?? def.subject,
      html: buildEmailHtml(args.name, template?.bodyText ?? def.bodyText, {
        aanhef: template?.aanhef ?? def.aanhef,
        buttonText: template?.buttonText ?? def.buttonText,
        buttonUrl: template?.buttonUrl ?? def.buttonUrl,
      }),
      apiKey: RESEND_API_KEY,
    });
  },
});

/**
 * "Morgen stopt je week met Benji" — voor Even Houvast-proeven, vastgehangen aan de
 * eigen proefklok (de dag voordat de trial afloopt). Eerlijk en zacht: er wordt niets
 * gewist, de gesprekken blijven bewaard. De knop leidt naar het Benji-maandaanbod, met
 * de sluitzin ("en zo niet, dan is dat ook goed") bewust ná de knop. Ien's toon.
 */
export const sendEhProefEindMail = internalAction({
  args: { email: v.string(), name: v.string() },
  handler: async (ctx, args) => {
    const RESEND_API_KEY = process.env.RESEND_API_KEY;
    if (!RESEND_API_KEY) throw new Error("RESEND_API_KEY niet geconfigureerd");

    const voornaam = (args.name || "daar").trim().split(/\s+/)[0] || "daar";
    const benjiUrl = "https://www.talktobenji.com/betalen/maand";
    const p = (t: string) =>
      `<p style="font-size:15px;line-height:1.7;color:#4a5568;font-family:system-ui,-apple-system,sans-serif;">${t}</p>`;

    const html = `
    <div style="font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;color:#2d3748;background:#fdf9f4;padding:32px 24px;">
      <p style="font-size:16px;margin-bottom:16px;font-family:system-ui,-apple-system,sans-serif;">Hoi ${voornaam},</p>
      ${p("Morgen loopt je week met Benji af.")}
      ${p("Ik weet niet wat je hem verteld hebt. Dat kan ik niet zien en dat wil ik ook niet. Maar als het je iets gebracht heeft, dan is er een manier om verder te gaan.")}
      ${p("Met Benji kun je gewoon blijven praten, wanneer je hem nodig hebt, voor een klein bedrag per maand. Je gesprekken blijven bewaard, wat je ook kiest.")}
      <div style="margin:30px 0;">
        <a href="${benjiUrl}" style="background-color:#6d84a8;color:#ffffff;padding:14px 28px;border-radius:8px;text-decoration:none;font-size:15px;font-weight:600;display:inline-block;font-family:system-ui,-apple-system,sans-serif;">Verder met Benji &rarr;</a>
      </div>
      ${p("En zo niet, dan is dat ook goed.")}
      <p style="font-size:15px;margin-top:24px;color:#4a5568;font-family:system-ui,-apple-system,sans-serif;">Met warme groet,</p>
      <table cellpadding="0" cellspacing="0" border="0" style="margin-top:12px;">
        <tr>
          <td style="padding-right:14px;vertical-align:middle;">
            <img src="https://talktobenji.com/images/ien-founder.png" alt="Ien" width="56" height="56" style="border-radius:50%;display:block;width:56px;height:56px;object-fit:cover;" />
          </td>
          <td style="vertical-align:middle;">
            <p style="font-size:15px;font-weight:600;color:#2d3748;margin:0;padding:0;font-family:system-ui,-apple-system,sans-serif;">Ien</p>
            <p style="font-size:13px;color:#718096;margin:3px 0 0 0;padding:0;font-family:system-ui,-apple-system,sans-serif;">Founder van Talk To Benji</p>
          </td>
        </tr>
      </table>
      <p style="font-size:12px;color:#a0aec0;margin-top:28px;border-top:1px solid #e2e8f0;padding-top:16px;font-family:system-ui,-apple-system,sans-serif;">
        Vragen? Stuur een mail naar <a href="mailto:contactmetien@talktobenji.com" style="color:#6d84a8;">contactmetien@talktobenji.com</a>
      </p>
    </div>`;

    await sendEmail({
      to: args.email,
      subject: "Morgen stopt je week met Benji",
      html,
      apiKey: RESEND_API_KEY,
    });
  },
});

export const sendSupportEmail = internalAction({
  args: {
    userEmail: v.optional(v.string()),
    feedbackType: v.string(),
    onderwerp: v.string(),
    bericht: v.string(),
    imageUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const RESEND_API_KEY = process.env.RESEND_API_KEY;

    console.log("sendSupportEmail aangeroepen met:", {
      userEmail: args.userEmail,
      onderwerp: args.onderwerp,
      hasApiKey: !!RESEND_API_KEY,
    });

    if (!RESEND_API_KEY) {
      console.error("RESEND_API_KEY niet gevonden in environment variables");
      throw new Error("RESEND_API_KEY niet geconfigureerd");
    }

    const emailHtml = `
      <h2>Nieuw Support Bericht</h2>
      <p><strong>Van:</strong> ${args.userEmail || "Anoniem"}</p>
      <p><strong>Type:</strong> ${args.feedbackType}</p>
      <p><strong>Onderwerp:</strong> ${args.onderwerp}</p>
      <hr />
      <h3>Bericht:</h3>
      <p style="white-space: pre-wrap;">${args.bericht}</p>
      ${args.imageUrl ? `<hr /><p><strong>Bijgevoegde afbeelding:</strong></p><img src="${args.imageUrl}" alt="Screenshot" style="max-width: 600px; border: 1px solid #ddd; border-radius: 8px;" />` : ""}
      <hr />
      <p style="color: #666; font-size: 12px;">
        Reageer direct op dit bericht om contact op te nemen met ${args.userEmail || "de gebruiker"}.
      </p>
    `;

    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: "Talk To Benji <noreply@talktobenji.com>",
          to: ["contactmetien@talktobenji.com"],
          reply_to: args.userEmail || undefined,
          subject: `Support: ${args.onderwerp}`,
          html: emailHtml,
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        console.error("Resend API error:", {
          status: response.status,
          statusText: response.statusText,
          error,
        });
        throw new Error(`Email verzenden mislukt: ${error}`);
      }

      const data = await response.json();
      console.log("✅ Email succesvol verzonden:", data);
      return data;
    } catch (error) {
      console.error("❌ Error sending email:", error);
      throw error;
    }
  },
});

/**
 * Stuur admin-notificatie als een gebruiker zijn abonnement opzegt.
 */
export const sendWelcomeEmail = internalAction({
  args: {
    email: v.string(),
    name: v.string(),
  },
  handler: async (ctx, args) => {
    const RESEND_API_KEY = process.env.RESEND_API_KEY;
    if (!RESEND_API_KEY) return;

    const firstName = args.name.split(" ")[0] || args.name;

    // Bewerkbaar via de admin (Mailsysteem → Account-mails). Zonder opgeslagen
    // versie valt alles terug op de tekst hieronder, dus het gedrag blijft gelijk.
    const tpl = await ctx.runQuery(internal.emailTemplates.getTemplateInternal, { key: "welkom" });
    const gratisRegel = "Je eerste vijf gesprekken zijn gratis, zonder tijdslimiet";
    const DEFAULT_BODY = [
      "Fijn dat je er bent.",
      "Ik weet niet precies wat je op dit moment draagt, maar dat je hier bent betekent iets. Het vraagt moed om ergens naar op zoek te gaan als je verdriet hebt.",
      `${gratisRegel}. Er is geen goede of verkeerde manier: een gesprek met Benji, een dagelijkse check-in, herinneringen bewaren in Memories, of bladeren door gedichten die zeggen wat jij zelf niet onder woorden kunt brengen.`,
      "Benji is er wanneer je hem nodig hebt. Overdag, 's avonds, midden in de nacht. Zonder oordeel, zonder haast.",
      "Neem de tijd. Je hoeft nergens klaar voor te zijn.",
    ].join("\n\n");

    const subject = tpl?.subject?.trim() || "Welkom bij Talk To Benji";
    const bodyText = tpl?.bodyText?.trim() || DEFAULT_BODY;
    const buttonText = tpl?.buttonText?.trim() || "Ga verder met Benji";
    const buttonUrl = tpl?.buttonUrl?.trim() || "https://talktobenji.com/chat";

    const bodyHtml = bodyText
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => `<p style="font-size: 15px; line-height: 1.7; color: #4a5568;">${p.replace(/\n/g, "<br/>")}</p>`)
      .join("\n");

    const html = `
      <div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; color: #2d3748;">
        <p style="font-size: 16px; margin-bottom: 8px;">Hi ${firstName},</p>

        ${bodyHtml}

        <div style="margin: 28px 0 8px 0;">
          <p style="font-size: 13px; color: #9ca3af; margin: 0 0 10px 0; text-transform: uppercase; letter-spacing: 0.05em;">Dit is wat je bij Talk To Benji vindt</p>
          <img
            src="https://talktobenji.com/images/app-screenshot.png"
            alt="Talk To Benji — Mijn plek"
            width="520"
            style="width: 100%; max-width: 520px; border-radius: 12px; border: 1px solid #e5e7eb; display: block;"
          />
        </div>

        <div style="margin: 28px 0;">
          <a href="${buttonUrl}"
             style="background-color: #6d84a8; color: white; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-size: 15px; font-weight: 600; display: inline-block;">
            ${buttonText}
          </a>
        </div>

        <p style="font-size: 15px; margin-top: 24px; color: #4a5568;">Met warme groet,</p>
        <table cellpadding="0" cellspacing="0" border="0" style="margin-top: 12px;">
          <tr>
            <td style="padding-right: 14px; vertical-align: middle;">
              <img src="https://talktobenji.com/images/ien-founder.png" alt="Ien" width="56" height="56" style="border-radius: 50%; display: block; width: 56px; height: 56px; object-fit: cover;" />
            </td>
            <td style="vertical-align: middle;">
              <p style="font-size: 15px; font-weight: 600; color: #2d3748; margin: 0; padding: 0;">Ien</p>
              <p style="font-size: 13px; color: #718096; margin: 3px 0 0 0; padding: 0;">Founder van TalkToBenji</p>
            </td>
          </tr>
        </table>
      </div>
    `;

    await sendEmail({
      to: args.email,
      subject,
      html,
      apiKey: RESEND_API_KEY,
    });
  },
});

/** Admin: stuur testversie van de welkomstmail */
export const sendTestWelcomeEmail = action({
  args: { adminToken: v.string(), email: v.string(), name: v.string() },
  handler: async (ctx, args) => {
    await ctx.runQuery(api.adminAuth.validateToken, { adminToken: args.adminToken });
    await ctx.runAction(internal.emails.sendWelcomeEmail, {
      email: args.email,
      name: args.name,
    });
  },
});

async function sendRenewalEmail(
  ctx: any,
  args: { email: string; name: string; expiresAt: number },
  templateKey: string,
  def: { subject: string; aanhef?: string; bodyText: string; buttonText?: string; buttonUrl?: string; upsellText?: string; upsellUrl?: string },
  apiKey: string,
) {
  const einddatum = new Date(args.expiresAt).toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" });
  const template = await ctx.runQuery(internal.emailTemplates.getTemplateInternal, { key: templateKey });
  const bodyText = (template?.bodyText ?? def.bodyText).replace(/\{einddatum\}/g, einddatum);
  await sendEmail({
    to: args.email,
    subject: (template?.subject ?? def.subject).replace(/\{einddatum\}/g, einddatum),
    html: buildEmailHtml(args.name, bodyText, {
      aanhef: template?.aanhef ?? def.aanhef,
      buttonText: template?.buttonText ?? def.buttonText,
      buttonUrl: template?.buttonUrl ?? def.buttonUrl,
      upsellText: template?.upsellText ?? def.upsellText,
      upsellUrl: template?.upsellUrl ?? def.upsellUrl,
    }),
    apiKey,
  });
}

// ── Jaar ──
export const sendJaarRenewalEmail1 = internalAction({
  args: { email: v.string(), name: v.string(), expiresAt: v.number() },
  handler: async (ctx, args) => {
    const k = process.env.RESEND_API_KEY; if (!k) return;
    await sendRenewalEmail(ctx, args, "renewal_jaar_1", DEFAULT_TEMPLATES.renewal_jaar_1, k);
  },
});
export const sendJaarRenewalEmail2 = internalAction({
  args: { email: v.string(), name: v.string(), expiresAt: v.number() },
  handler: async (ctx, args) => {
    const k = process.env.RESEND_API_KEY; if (!k) return;
    await sendRenewalEmail(ctx, args, "renewal_jaar_2", DEFAULT_TEMPLATES.renewal_jaar_2, k);
  },
});
export const sendJaarRenewalEmail3 = internalAction({
  args: { email: v.string(), name: v.string(), expiresAt: v.number() },
  handler: async (ctx, args) => {
    const k = process.env.RESEND_API_KEY; if (!k) return;
    await sendRenewalEmail(ctx, args, "renewal_jaar_3", DEFAULT_TEMPLATES.renewal_jaar_3, k);
  },
});

// ── Kwartaal ──
export const sendKwartaalRenewalEmail1 = internalAction({
  args: { email: v.string(), name: v.string(), expiresAt: v.number() },
  handler: async (ctx, args) => {
    const k = process.env.RESEND_API_KEY; if (!k) return;
    await sendRenewalEmail(ctx, args, "renewal_kwartaal_1", DEFAULT_TEMPLATES.renewal_kwartaal_1, k);
  },
});
export const sendKwartaalRenewalEmail2 = internalAction({
  args: { email: v.string(), name: v.string(), expiresAt: v.number() },
  handler: async (ctx, args) => {
    const k = process.env.RESEND_API_KEY; if (!k) return;
    await sendRenewalEmail(ctx, args, "renewal_kwartaal_2", DEFAULT_TEMPLATES.renewal_kwartaal_2, k);
  },
});
export const sendKwartaalRenewalEmail3 = internalAction({
  args: { email: v.string(), name: v.string(), expiresAt: v.number() },
  handler: async (ctx, args) => {
    const k = process.env.RESEND_API_KEY; if (!k) return;
    await sendRenewalEmail(ctx, args, "renewal_kwartaal_3", DEFAULT_TEMPLATES.renewal_kwartaal_3, k);
  },
});

// ── Maand ──
export const sendMaandRenewalEmail1 = internalAction({
  args: { email: v.string(), name: v.string(), expiresAt: v.number() },
  handler: async (ctx, args) => {
    const k = process.env.RESEND_API_KEY; if (!k) return;
    await sendRenewalEmail(ctx, args, "renewal_maand_1", DEFAULT_TEMPLATES.renewal_maand_1, k);
  },
});
export const sendMaandRenewalEmail2 = internalAction({
  args: { email: v.string(), name: v.string(), expiresAt: v.number() },
  handler: async (ctx, args) => {
    const k = process.env.RESEND_API_KEY; if (!k) return;
    await sendRenewalEmail(ctx, args, "renewal_maand_2", DEFAULT_TEMPLATES.renewal_maand_2, k);
  },
});
export const sendMaandRenewalEmail3 = internalAction({
  args: { email: v.string(), name: v.string(), expiresAt: v.number() },
  handler: async (ctx, args) => {
    const k = process.env.RESEND_API_KEY; if (!k) return;
    await sendRenewalEmail(ctx, args, "renewal_maand_3", DEFAULT_TEMPLATES.renewal_maand_3, k);
  },
});

export const sendCancellationNotification = internalAction({
  args: {
    userEmail: v.string(),
    userName: v.optional(v.string()),
    reason: v.string(),
    valuable: v.string(),
    wouldRecommend: v.string(),
    expiresAt: v.number(),
  },
  handler: async (_ctx, args) => {
    const RESEND_API_KEY = process.env.RESEND_API_KEY;
    if (!RESEND_API_KEY) return;

    const einddatum = new Date(args.expiresAt).toLocaleDateString("nl-NL", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    const html = `
      <div style="font-family: Georgia, serif; max-width: 560px; margin: 0 auto; color: #2d3748;">
        <h2 style="font-size: 18px; color: #2d3748;">Abonnement opgezegd</h2>
        <table style="width: 100%; border-collapse: collapse; font-size: 15px; margin-top: 16px;">
          <tr><td style="padding: 8px 0; color: #718096; width: 160px;">Gebruiker</td><td style="padding: 8px 0;">${args.userName ?? "—"} (${args.userEmail})</td></tr>
          <tr><td style="padding: 8px 0; color: #718096;">Toegang tot</td><td style="padding: 8px 0;">${einddatum}</td></tr>
          <tr><td style="padding: 8px 0; color: #718096;">Reden</td><td style="padding: 8px 0;">${args.reason}</td></tr>
          <tr><td style="padding: 8px 0; color: #718096;">Meest waardevol</td><td style="padding: 8px 0;">${args.valuable}</td></tr>
          <tr><td style="padding: 8px 0; color: #718096;">Zou aanraden</td><td style="padding: 8px 0;">${args.wouldRecommend}</td></tr>
        </table>
        <p style="font-size: 13px; color: #a0aec0; margin-top: 24px;">Vergeet niet het abonnement ook in KennisShop te annuleren.</p>
      </div>
    `;

    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "Talk To Benji <noreply@talktobenji.com>",
        to: [ADMIN_EMAIL],
        subject: `Abonnement opgezegd — ${args.userEmail}`,
        html,
      }),
    });
  },
});
