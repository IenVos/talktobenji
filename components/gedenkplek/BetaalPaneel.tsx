"use client";

import { useEffect, useRef, useState } from "react";
import { loadStripe, type StripeElementsOptions } from "@stripe/stripe-js";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";

/**
 * Slide-up betaalpaneel op de Troostplek zelf. In plaats van doorklikken naar een
 * aparte betaalpagina schuift dit paneel open óver de plek, met het Stripe-kaartveld
 * erin. Na betaling zet de webhook de plek op online (verlengBetaling) en dat
 * verschijnt vanzelf (Convex is reactief). Hergebruikt dezelfde betaal-plumbing als
 * /betalen/[slug]: create-payment-intent (slug "troostplek" + gedenkplekSlug) + confirmPayment.
 */

const stripePublishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise = stripePublishableKey ? loadStripe(stripePublishableKey) : null;

const PRODUCT_SLUG = "troostplek";

export function BetaalPaneel({
  plekSlug,
  plekNaam,
  prefillEmail,
  modus = "online",
  onClose,
}: {
  plekSlug: string;
  plekNaam: string;
  prefillEmail?: string;
  /** "online" = eerste keer online zetten, "verleng" = een al-online plek verlengen. */
  modus?: "online" | "verleng";
  onClose: () => void;
}) {
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [fout, setFout] = useState<string | null>(null);
  const [zichtbaar, setZichtbaar] = useState(false);

  // Inschuif-animatie: eerst mounten, dan de transform aanzetten.
  useEffect(() => {
    const t = requestAnimationFrame(() => setZichtbaar(true));
    return () => cancelAnimationFrame(t);
  }, []);

  // Betaalsessie (clientSecret) ophalen zodra het paneel opent.
  useEffect(() => {
    let afgebroken = false;
    (async () => {
      for (let poging = 1; poging <= 3; poging++) {
        try {
          const res = await fetch("/api/stripe/create-payment-intent", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              slug: PRODUCT_SLUG,
              countryCode: "NL",
              gedenkplekSlug: plekSlug,
            }),
          });
          const data = await res.json();
          if (afgebroken) return;
          if (data.clientSecret) {
            setClientSecret(data.clientSecret);
            return;
          }
          setFout(data.error || "Kon de betaling niet starten.");
        } catch {
          setFout("Verbindingsfout. Probeer het zo nog eens.");
        }
        if (poging < 3) await new Promise((r) => setTimeout(r, 700 * poging));
      }
    })();
    return () => {
      afgebroken = true;
    };
  }, [plekSlug]);

  const sluit = () => {
    setZichtbaar(false);
    setTimeout(onClose, 250);
  };

  // Zelfde Stripe-stijl als de betaalpagina: witte betaalkaartjes, blauwe omranding
  // bij selectie (geen blauwe vulling), en de sitefont in het veld.
  const elementsOptions: StripeElementsOptions | undefined = clientSecret
    ? {
        clientSecret,
        appearance: {
          theme: "stripe",
          variables: {
            colorPrimary: "#6d84a8",
            colorBackground: "#ffffff",
            colorText: "#44403c",
            colorDanger: "#dc2626",
            fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
            fontSizeBase: "16px",
            borderRadius: "10px",
            spacingUnit: "6px",
          },
        },
      }
    : undefined;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center"
      role="dialog"
      aria-modal="true"
    >
      {/* Vervaagde plek op de achtergrond */}
      <div
        onClick={sluit}
        className={`absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ${
          zichtbaar ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Het paneel dat van onderen omhoog schuift */}
      <div
        className={`relative w-full max-w-[460px] rounded-t-[2rem] bg-[#fdf9f4] px-6 pb-8 pt-3 shadow-[0_-10px_40px_rgba(40,50,70,0.25)] transition-transform duration-300 ease-out ${
          zichtbaar ? "translate-y-0" : "translate-y-full"
        }`}
        style={{ maxHeight: "92vh", overflowY: "auto" }}
      >
        {/* Handvat + sluiten */}
        <div className="mb-3 flex items-center justify-center">
          <span className="h-1.5 w-10 rounded-full bg-stone-300" />
        </div>
        <button
          type="button"
          onClick={sluit}
          aria-label="Sluiten"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white text-stone-500 shadow-sm transition hover:text-stone-800"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="h-4 w-4">
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>

        <div className="text-center">
          <h2 className="text-[20px] font-semibold text-stone-800">
            {modus === "verleng"
              ? `Verleng de Troostplek voor ${plekNaam}`
              : `Zet de Troostplek voor ${plekNaam} online`}
          </h2>
          <p className="mt-1.5 text-[14px] leading-relaxed text-stone-500">
            {modus === "verleng"
              ? "Zo blijft 'ie nog een jaar online, zodat familie en vrienden herinneringen kunnen blijven delen. 12 euro per jaar."
              : "Dan kunnen familie en vrienden ook herinneringen bij je achterlaten. 12 euro per jaar. Daarna kun je 'm downloaden of verlengen."}
          </p>
        </div>

        <div className="mt-5">
          {fout && !clientSecret ? (
            <div className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-4 text-center text-[14px] text-rose-600">
              {fout}
            </div>
          ) : !clientSecret || !stripePromise || !elementsOptions ? (
            <div className="flex items-center justify-center py-10">
              <span className="h-6 w-6 animate-spin rounded-full border-2 border-stone-300 border-t-[#6aa9d6]" />
            </div>
          ) : (
            <Elements key={clientSecret} stripe={stripePromise} options={elementsOptions}>
              <BetaalFormulier
                clientSecret={clientSecret}
                plekSlug={plekSlug}
                prefillEmail={prefillEmail}
                modus={modus}
              />
            </Elements>
          )}
        </div>
      </div>
    </div>
  );
}

function BetaalFormulier({
  clientSecret,
  plekSlug,
  prefillEmail,
  modus = "online",
}: {
  clientSecret: string;
  plekSlug: string;
  prefillEmail?: string;
  modus?: "online" | "verleng";
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [email, setEmail] = useState(prefillEmail ?? "");
  const [bezig, setBezig] = useState(false);
  const [klaar, setKlaar] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  const betaal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    const mail = email.trim();
    if (!mail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
      setFout("Vul een geldig e-mailadres in.");
      emailRef.current?.focus();
      return;
    }
    setBezig(true);
    setFout(null);

    // Metadata (e-mail) aan de betaling hangen, net als op de betaalpagina.
    try {
      await fetch("/api/stripe/create-payment-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: PRODUCT_SLUG,
          gedenkplekSlug: plekSlug,
          email: mail,
          name: mail,
          paymentIntentId: clientSecret.split("_secret_")[0],
        }),
      });
    } catch {
      /* niet fataal: de betaling gaat door */
    }

    try {
      const { error } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          // Lukt een kaart zonder extra verificatie, dan blijven we hier (redirect:
          // "if_required"). Vraagt de bank wél om bevestiging, dan keert de maker na
          // de redirect terug op de eigen plek, die dan online staat.
          return_url: `${window.location.origin}/${plekSlug}`,
          // iDEAL/Bancontact vereisen een naam. We verzamelen die niet apart
          // (name: "never" op het Element), dus geven we 'm hier mee — net als de
          // betaalpagina. Zonder naam gooit Stripe een integration-error (throw),
          // en dan bleef de knop eeuwig op "Even…" hangen.
          payment_method_data: { billing_details: { name: mail, email: mail } },
        },
        redirect: "if_required",
      });

      if (error) {
        setFout(error.message ?? "Er ging iets mis met de betaling.");
        setBezig(false);
        return;
      }
    } catch (err) {
      // Vangnet: welke fout confirmPayment ook gooit, de knop mag nooit blijven draaien.
      setFout(err instanceof Error ? err.message : "Er ging iets mis met de betaling.");
      setBezig(false);
      return;
    }
    // Gelukt zonder redirect: de webhook zet de plek zo op online (Convex reactief).
    setKlaar(true);
    setBezig(false);
  };

  if (klaar) {
    return (
      <div className="py-6 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#eef5fb] text-[#6aa9d6]">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </div>
        <p className="text-[16px] font-medium text-stone-800">Gelukt, dankjewel</p>
        <p className="mt-1.5 text-[14px] leading-relaxed text-stone-500">
          {modus === "verleng"
            ? "Je Troostplek blijft nog een jaar online. Je ontvangt ook een bevestiging per mail."
            : "Je Troostplek komt nu online. Dat kan een paar tellen duren; daarna kun je 'm delen. Je ontvangt ook een bevestiging per mail."}
        </p>
      </div>
    );
  }

  const inputClass =
    "w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-800 placeholder:text-stone-400 focus:border-[#6aa9d6] focus:outline-none focus:ring-2 focus:ring-[#6aa9d6]/20";

  return (
    <form onSubmit={betaal} className="space-y-4">
      <div>
        <label className="mb-1.5 block text-sm font-medium text-stone-700">Je e-mailadres</label>
        <input
          ref={emailRef}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="jij@voorbeeld.nl"
          className={inputClass}
        />
        <p className="mt-1 text-[12px] text-stone-400">Voor je bevestiging en de factuur.</p>
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-stone-700">Betaalgegevens</label>
        <div className="rounded-xl border border-stone-200 bg-white p-4">
          <PaymentElement options={{ fields: { billingDetails: { name: "never" } } }} />
        </div>
      </div>

      {fout && <p className="text-center text-[13px] text-rose-600">{fout}</p>}

      <button
        type="submit"
        disabled={bezig || !stripe}
        className="w-full rounded-xl bg-[#6aa9d6] px-4 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#5a97c4] disabled:opacity-60"
      >
        {bezig ? "Even…" : modus === "verleng" ? "Betaal 12 euro en verleng" : "Betaal 12 euro en zet online"}
      </button>
      <div className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 pt-1 text-stone-400">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3" aria-hidden="true">
          <rect x="3" y="11" width="18" height="11" rx="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
        <span className="text-[11px] font-medium">Je betaling is volledig beveiligd door</span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/stripe-wordmark.svg" alt="Stripe" className="h-[16px] w-auto" />
      </div>
    </form>
  );
}
