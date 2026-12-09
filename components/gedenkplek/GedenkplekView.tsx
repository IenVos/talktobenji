"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { HartLoslaten } from "./HartLoslaten";

// Stripe pas laden als het betaalpaneel echt opengaat (niet op demo-/voorbeeldplekken).
const BetaalPaneel = dynamic(
  () => import("./BetaalPaneel").then((m) => m.BetaalPaneel),
  { ssr: false }
);

/** Warme, humanistische serif voor naam/datums/herinnering. Keepsake-gevoel. */
const serif = {
  fontFamily:
    '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, Cambria, "Times New Roman", serif',
};

export type GedenkBericht = {
  id?: string;
  naam: string;
  tekst: string;
  fotoUrl?: string | null;
  fotoMaat?: "klein" | "normaal" | "groot" | "lang";
  goedgekeurd?: boolean;
  aangemaakt: number;
};

export type GedenkplekData = {
  slug?: string;
  naam: string;
  type: "huisdier" | "mens";
  vanaf?: string;
  tot?: string;
  herinnering: string;
  fotoUrl?: string | null;
  kaarsjesCount: number;
  kaarsjesNamen?: string[];
  betaaldTot?: number | null; // M2 jaarmodel: vervaldatum (ms). Leeg = nog niet betaald.
  online?: boolean; // deel-slot: is de plek publiek zichtbaar/deelbaar? (undefined = demo/oud = ja)
  makerEmail?: string; // alleen in beheer-stand: om het betaalpaneel voor te vullen
  berichten: GedenkBericht[];
};

function datumRegel(vanaf?: string, tot?: string) {
  if (vanaf && tot) return `${vanaf}  ·  ${tot}`; // middot, geen gedachtestreepje
  if (vanaf) return vanaf;
  if (tot) return tot;
  return "";
}

function tijdGeleden(ms: number) {
  const diff = Date.now() - ms;
  const dag = 86400000;
  if (diff < 3600000) return "zojuist";
  if (diff < dag) return "vandaag";
  if (diff < 2 * dag) return "gisteren";
  const dagen = Math.floor(diff / dag);
  if (dagen < 30) return `${dagen} dagen geleden`;
  const maanden = Math.floor(dagen / 30);
  if (maanden < 12) return `${maanden} ${maanden === 1 ? "maand" : "maanden"} geleden`;
  const jaren = Math.floor(dagen / 365);
  return `${jaren} ${jaren === 1 ? "jaar" : "jaar"} geleden`;
}

/** Radical inverse (Halton): verdeelt punten gelijkmatig over 0–1. */
function halton(i: number, basis: number) {
  let f = 1;
  let r = 0;
  while (i > 0) {
    f /= basis;
    r += f * (i % basis);
    i = Math.floor(i / basis);
  }
  return r;
}

/** Vaste plek/ritme per sterretje (stabiel tussen renders). De Halton-reeks
 *  (basis 2 en 3) zorgt dat elke volgende ster de gaten opvult, dus de lucht
 *  blijft netjes verdeeld, hoeveel sterren er ook zijn. Een kleine jitter houdt
 *  het natuurlijk (niet te wiskundig). */
function sterPositie(i: number) {
  const hx = halton(i + 1, 2);
  const hy = halton(i + 1, 3);
  const a = Math.sin((i + 1) * 12.9898) * 43758.5453;
  const b = Math.sin((i + 1) * 78.233) * 12543.123;
  const fx = a - Math.floor(a);
  const fy = b - Math.floor(b);
  let left = 4 + hx * 92 + (fx - 0.5) * 5; // ~4–96%
  let top = 4 + hy * 60 + (fy - 0.5) * 5; // ~4–64% van de lucht
  left = Math.min(96, Math.max(3, left));
  top = Math.min(66, Math.max(3, top));
  // Foto-zone (+ marge) uitsluiten: geen sterren achter de foto, want daar
  // zijn ze onzichtbaar. Valt een ster erin, dan naar de lucht erboven.
  const dx = (left - 50) / 24;
  const dy = (top - 75) / 27;
  if (dx * dx + dy * dy < 1) {
    top = 4 + hy * 38; // ruim boven de foto (4–42%)
  }
  return {
    left,
    top,
    size: 7 + Math.round(fx * 7), // 7–14px
    // Drie duidelijk verschillende twinkel-ritmes, zodat de sterren
    // zichtbaar wisselend van elkaar flikkeren (niet synchroon).
    dur: 2.6 + (i % 3) * 0.7 + fx * 1.1, // ~2.6–5.0s, in 3 groepen
    delay: (i % 3) * 1.2 + fy * 1.1, // 3 fasen ~1.2s uit elkaar + jitter
  };
}

/** De lucht met twinkelende sterretjes: één per losgelaten hartje. */
function Sterrenhemel({ aantal }: { aantal: number }) {
  const n = Math.min(Math.max(aantal, 0), 50);
  // Sterren die er bij het laden al waren, verschijnen zacht. Elk NIEUW
  // losgelaten hartje laat zijn sterretje vanuit de foto omhoog lopen en
  // zich op de lucht verdelen.
  const [basis] = useState(n);
  return (
    <div className="gp-sterren" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => {
        const p = sterPositie(i);
        const nieuw = i >= basis;
        return (
          <span
            key={i}
            className={nieuw ? "gp-ster gp-ster--vlieg" : "gp-ster"}
            style={
              {
                left: `${p.left}%`,
                top: `${p.top}%`,
                width: p.size,
                height: p.size,
                ["--tw-dur" as any]: `${p.dur}s`,
                ["--tw-delay" as any]: `${p.delay}s`,
                ["--eind-left" as any]: `${p.left}%`,
                ["--eind-top" as any]: `${p.top}%`,
              } as React.CSSProperties
            }
          >
            <svg viewBox="0 0 24 24" width="100%" height="100%">
              <path
                d="M12 2.5 L13.7 10.3 L21.5 12 L13.7 13.7 L12 21.5 L10.3 13.7 L2.5 12 L10.3 10.3 Z"
                fill="#fffdf4"
              />
            </svg>
          </span>
        );
      })}
      <style jsx>{`
        .gp-sterren {
          position: absolute;
          inset: 0;
          pointer-events: none;
        }
        .gp-ster {
          position: absolute;
          display: block;
          transform: translate(-50%, -50%);
          filter: drop-shadow(0 0 3px rgba(255, 250, 230, 0.9));
          opacity: 0;
          animation-name: gp-ster-in, gp-ster-tw;
          animation-duration: 1.3s, var(--tw-dur);
          animation-timing-function: ease-out, ease-in-out;
          animation-iteration-count: 1, infinite;
          animation-fill-mode: both, none;
          animation-delay: 0s, calc(1.3s + var(--tw-delay));
        }
        @keyframes gp-ster-in {
          0% {
            opacity: 0;
            transform: translate(-50%, calc(-50% + 150px)) scale(0.15) rotate(-25deg);
          }
          30% {
            opacity: 1;
            transform: translate(-50%, calc(-50% + 80px)) scale(0.8) rotate(-10deg);
          }
          72% {
            opacity: 1;
            transform: translate(-50%, calc(-50% - 6px)) scale(1.3) rotate(5deg);
          }
          100% {
            opacity: 0.9;
            transform: translate(-50%, -50%) scale(1) rotate(0deg);
          }
        }
        /* Nieuw sterretje: loopt vanuit de foto omhoog naar zijn plek. */
        .gp-ster--vlieg {
          animation-name: gp-ster-vlieg, gp-ster-tw;
          animation-duration: 1.7s, var(--tw-dur);
          animation-delay: 0s, calc(1.7s + var(--tw-delay));
        }
        @keyframes gp-ster-vlieg {
          0% {
            opacity: 0;
            left: 50%;
            top: var(--foto-top, 75%);
            transform: translate(-50%, -50%) scale(0.1) rotate(-15deg);
          }
          18% {
            opacity: 1;
          }
          100% {
            opacity: 0.9;
            left: var(--eind-left);
            top: var(--eind-top);
            transform: translate(-50%, -50%) scale(1) rotate(0deg);
          }
        }
        @keyframes gp-ster-tw {
          0%,
          100% {
            opacity: 0.35;
            transform: translate(-50%, -50%) scale(0.82);
          }
          50% {
            opacity: 1;
            transform: translate(-50%, -50%) scale(1.14);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .gp-ster {
            animation: none;
            opacity: 0.85;
          }
        }
      `}</style>
    </div>
  );
}

function BerichtInhoud({
  b,
  onFotoClick,
}: {
  b: GedenkBericht;
  onFotoClick?: (url: string) => void;
}) {
  // Zonder expliciete maat: natuurlijke weergave (zoals bij gewone plekken).
  // Met maat (demo/voorbeeld): klein, normaal of groot.
  const maat = b.fotoMaat;
  // "lang" = staande foto in volle lengte, responsive (geen bijsnijden).
  const fotoClass =
    maat === "klein"
      ? "h-40 w-40 object-cover"
      : maat === "groot"
      ? "h-80 w-full object-cover"
      : maat === "normaal"
      ? "h-60 w-full object-cover"
      : "h-auto w-full object-contain";
  return (
    <>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[14px] font-semibold text-stone-700">{b.naam}</span>
        <span className="shrink-0 text-[11px] text-stone-400">
          {tijdGeleden(b.aangemaakt)}
        </span>
      </div>
      {b.tekst?.trim() && (
        <p className="mt-1.5 whitespace-pre-line text-[14px] leading-relaxed text-stone-600">
          {b.tekst}
        </p>
      )}
      {b.fotoUrl && (
        <button
          type="button"
          onClick={() => onFotoClick?.(b.fotoUrl!)}
          aria-label="Foto bekijken"
          className={`mt-3 overflow-hidden rounded-xl ${
            maat === "klein" ? "inline-block" : "block w-full"
          }`}
        >
          <img
            src={b.fotoUrl}
            alt=""
            className={`${fotoClass} rounded-xl transition active:scale-[0.99]`}
          />
        </button>
      )}
    </>
  );
}

export function GedenkplekView({
  data,
  onHartje,
  onBericht,
  beheer = false,
  onKeur,
  onVerwijder,
  onVerwijderPlek,
  onHoofdfotoWijzig,
  onHerinneringWijzig,
}: {
  data: GedenkplekData;
  onHartje?: () => Promise<void> | void;
  onBericht?: (naam: string, tekst: string, foto?: File | null) => Promise<void> | void;
  beheer?: boolean;
  onKeur?: (id: string) => Promise<void> | void;
  onVerwijder?: (id: string) => Promise<void> | void;
  onVerwijderPlek?: () => Promise<void> | void;
  onHoofdfotoWijzig?: (foto: File) => Promise<void> | void;
  onHerinneringWijzig?: (tekst: string) => Promise<void> | void;
}) {
  const [bNaam, setBNaam] = useState("");
  const [bTekst, setBTekst] = useState("");
  const [bFoto, setBFoto] = useState<File | null>(null);
  const [bFotoPreview, setBFotoPreview] = useState<string | null>(null);
  const [bezig, setBezig] = useState(false);
  const [verstuurd, setVerstuurd] = useState(false);
  const [fotoBezig, setFotoBezig] = useState(false);
  const [groot, setGroot] = useState<{ url: string | null; portret: boolean } | null>(
    null
  );
  const hoofdfotoInput = useRef<HTMLInputElement>(null);

  // Aantal losgelaten hartjes = aantal sterretjes aan de hemel. Het sterretje
  // verschijnt pas nadat het opgestegen hartje achter de foto is verdwenen,
  // loopt dan omhoog en verdeelt zich over de lucht.
  const [hartCount, setHartCount] = useState(data.kaarsjesCount);
  const berichtFotoInput = useRef<HTMLInputElement>(null);

  // Maker kan de herinnering/quote-tekst aanpassen.
  const [herEdit, setHerEdit] = useState(false);
  const [herTekst, setHerTekst] = useState(data.herinnering ?? "");
  const [herBezig, setHerBezig] = useState(false);

  // Plek verwijderen: kleine prullenbak + eigen bevestig-popup.
  const [bevestigVerwijder, setBevestigVerwijder] = useState(false);
  const [verwijderBezig, setVerwijderBezig] = useState(false);

  // Betaalpaneel (slide-up) voor "zet online / verleng".
  const [betaalOpen, setBetaalOpen] = useState(false);
  const [betaalModus, setBetaalModus] = useState<"online" | "verleng">("online");

  // Delen: schone publieke URL + knoppen. Client-side bepaald (geen SSR-mismatch).
  const [deelUrl, setDeelUrl] = useState("");
  const [linkGekopieerd, setLinkGekopieerd] = useState(false);
  useEffect(() => {
    const url = data.slug
      ? `${window.location.origin}/${data.slug}`
      : window.location.href.split("?")[0];
    setDeelUrl(url); // nooit de beheersleutel meedelen
  }, [data.slug]);

  // Openingsboodschap die alvast klaarstaat als je de plek deelt. De maker kan 'm
  // aanpassen; doet 'ie dat niet, dan deelt 'ie gewoon deze tekst (geen gedoe).
  const [deelBericht, setDeelBericht] = useState(
    `Ik heb een Troostplek gemaakt voor ${data.naam}, een plek om samen herinneringen te bewaren. Wil je er ook een herinnering of een lief woord achterlaten?`
  );

  async function bewaarHerinnering() {
    if (!onHerinneringWijzig) return;
    setHerBezig(true);
    try {
      await onHerinneringWijzig(herTekst.trim());
      setHerEdit(false);
    } finally {
      setHerBezig(false);
    }
  }

  // Deel-slot: delen kan pas als de plek online is (betaald). undefined = demo/oude
  // plek = gewoon tonen.
  const online = data.online !== false;

  const wachtend = beheer ? data.berichten.filter((b) => b.goedgekeurd === false) : [];
  const zichtbaar = data.berichten.filter((b) => b.goedgekeurd !== false);

  async function plaatsBericht() {
    const naam = bNaam.trim();
    const tekst = bTekst.trim();
    if (!naam || !tekst) return;
    setBezig(true);
    try {
      if (onBericht) await onBericht(naam, tekst, bFoto);
      setBNaam("");
      setBTekst("");
      verwijderBerichtFoto();
      setVerstuurd(true);
      setTimeout(() => setVerstuurd(false), 5000);
    } finally {
      setBezig(false);
    }
  }

  function kiesBerichtFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setBFoto(f);
    setBFotoPreview(URL.createObjectURL(f));
  }

  function verwijderBerichtFoto() {
    if (bFotoPreview) URL.revokeObjectURL(bFotoPreview);
    setBFoto(null);
    setBFotoPreview(null);
    if (berichtFotoInput.current) berichtFotoInput.current.value = "";
  }

  async function kiesHoofdfoto(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f || !onHoofdfotoWijzig) return;
    setFotoBezig(true);
    try {
      await onHoofdfotoWijzig(f);
    } finally {
      setFotoBezig(false);
      if (hoofdfotoInput.current) hoofdfotoInput.current.value = "";
    }
  }

  async function kopieerLink() {
    try {
      await navigator.clipboard.writeText(deelUrl);
      setLinkGekopieerd(true);
      setTimeout(() => setLinkGekopieerd(false), 2000);
    } catch {
      /* klembord geblokkeerd: niets doen */
    }
  }

  async function deelInstagram() {
    // Instagram heeft geen directe deellink: link kopiëren + Instagram openen,
    // zodat de bezoeker 'm in een verhaal, bio of DM kan plakken.
    await kopieerLink();
    window.open("https://www.instagram.com/", "_blank", "noopener,noreferrer");
  }

  const waHref = `https://wa.me/?text=${encodeURIComponent(`${deelBericht}\n${deelUrl}`)}`;
  const fbHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(deelUrl)}`;
  const mailHref = `mailto:?subject=${encodeURIComponent(`Troostplek voor ${data.naam}`)}&body=${encodeURIComponent(`${deelBericht}\n\n${deelUrl}`)}`;


  return (
    <div className="gp-page min-h-screen w-full md:flex md:justify-center md:py-10 md:px-4">
      <div className="gp-root relative w-full max-w-[460px] pb-16 md:overflow-hidden md:rounded-[2.75rem] md:border md:border-stone-200/70 md:shadow-[0_22px_70px_rgba(80,90,110,0.2)]">
        {/* Hero: zachte lucht als sfeerachtergrond + portret in cirkel */}
        <div className="relative h-[300px] w-full overflow-hidden">
          <div className="gp-sky absolute inset-0" />
          <div className="gp-cloud gp-cloud--1" />
          <div className="gp-cloud gp-cloud--2" />
          <div className="gp-cloud gp-cloud--3" />
          {/* elk losgelaten hartje is een sterretje dat blijft twinkelen */}
          <Sterrenhemel aantal={hartCount} />
          {/* zachte, vervaagde wolkenbank: de lucht lost onderin op als mist */}
          <div className="gp-mist" aria-hidden="true" />
        </div>

        <div className="relative z-10 -mt-[152px] px-6 text-center">
          <button
            type="button"
            onClick={() => setGroot({ url: data.fotoUrl ?? null, portret: true })}
            aria-label="Foto bekijken"
            className="mx-auto block h-36 w-36 overflow-hidden rounded-full border-[5px] border-white bg-stone-100 shadow-xl transition active:scale-[0.98]"
          >
            {data.fotoUrl ? (
              <img
                src={data.fotoUrl}
                alt={data.naam}
                style={{ objectPosition: "50% 32%" }}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-stone-300">
                <span style={serif} className="text-5xl">
                  {data.naam.charAt(0)}
                </span>
              </div>
            )}
          </button>
          {beheer && onHoofdfotoWijzig && (
            <input
              ref={hoofdfotoInput}
              type="file"
              accept="image/*"
              onChange={kiesHoofdfoto}
              className="hidden"
            />
          )}

          <h1
            style={serif}
            className="mt-5 text-[34px] leading-tight text-stone-800"
          >
            {data.naam}
          </h1>
          {datumRegel(data.vanaf, data.tot) && (
            <p
              style={serif}
              className="mt-1.5 text-[15px] tracking-[0.18em] text-stone-400"
            >
              {datumRegel(data.vanaf, data.tot)}
            </p>
          )}
        </div>

        {/* Herinnering (de maker kan de tekst aanpassen) */}
        {(data.herinnering || (beheer && onHerinneringWijzig)) && (
          <div className="mt-8 px-6">
            {herEdit ? (
              <div className="rounded-2xl bg-white/80 px-5 py-5 shadow-[0_2px_20px_rgba(120,100,70,0.08)] ring-1 ring-stone-100">
                <textarea
                  value={herTekst}
                  onChange={(e) => setHerTekst(e.target.value)}
                  rows={5}
                  placeholder="Een paar woorden ter herinnering…"
                  style={serif}
                  className="w-full resize-none rounded-xl border border-stone-200 bg-white px-4 py-3 text-center text-[16px] italic leading-[1.7] text-stone-600 outline-none focus:border-[#6aa9d6]"
                />
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={bewaarHerinnering}
                    disabled={herBezig}
                    className="flex-1 rounded-lg bg-[#6aa9d6] px-3 py-2 text-[13px] font-medium text-white transition hover:bg-[#5a97c4] disabled:opacity-70"
                  >
                    {herBezig ? "Bewaren…" : "Bewaren"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHerTekst(data.herinnering ?? "");
                      setHerEdit(false);
                    }}
                    className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-[13px] text-stone-500 transition hover:bg-stone-50"
                  >
                    Annuleren
                  </button>
                </div>
              </div>
            ) : data.herinnering ? (
              <div className="relative rounded-2xl bg-white/70 px-6 py-7 shadow-[0_2px_20px_rgba(120,100,70,0.08)] ring-1 ring-stone-100">
                <span
                  style={serif}
                  className="pointer-events-none absolute left-3 top-1 select-none text-5xl text-amber-200"
                >
                  &ldquo;
                </span>
                <p
                  style={serif}
                  className="relative whitespace-pre-line text-center text-[17px] italic leading-[1.8] text-stone-600"
                >
                  {data.herinnering}
                </p>
                {beheer && onHerinneringWijzig && (
                  <button
                    type="button"
                    onClick={() => {
                      setHerTekst(data.herinnering ?? "");
                      setHerEdit(true);
                    }}
                    aria-label="Herinnering aanpassen"
                    className="gp-print-verbergen absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-stone-400 shadow-sm transition hover:text-[#6aa9d6]"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-3.5 w-3.5"
                    >
                      <path d="M12 20h9" />
                      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
                    </svg>
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setHerTekst("");
                  setHerEdit(true);
                }}
                className="gp-print-verbergen flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-stone-300 bg-white/40 px-6 py-6 text-[14px] text-stone-400 transition hover:border-[#6aa9d6] hover:text-[#6aa9d6]"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                >
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
                </svg>
                Een herinnering toevoegen
              </button>
            )}
          </div>
        )}

        {/* Hartje loslaten */}
        <div className="gp-print-verbergen mt-12 px-6">
          <HartLoslaten
            count={hartCount}
            slug={data.slug}
            onLosgelaten={() => {
              const p = onHartje?.();
              // Sterretje pas tonen als het hartje achter de foto is verdwenen.
              window.setTimeout(() => setHartCount((c) => c + 1), 2200);
              return p;
            }}
          />
        </div>

        {/* Herinneringenmuur */}
        <div className="mt-14 px-6">
          <h2
            style={serif}
            className="text-center text-[22px] text-stone-700"
          >
            Herinneringen
          </h2>
          <p className="gp-print-verbergen mt-1 text-center text-[13px] text-stone-400">
            Laat een herinnering of een lief woord achter
          </p>

          {/* Formulier */}
          <div className="gp-print-verbergen mt-6 rounded-2xl bg-white/70 p-4 shadow-sm ring-1 ring-stone-100">
            <input
              type="text"
              value={bNaam}
              onChange={(e) => setBNaam(e.target.value)}
              placeholder="Je naam"
              maxLength={40}
              className="w-full rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-100"
            />
            <textarea
              value={bTekst}
              onChange={(e) => setBTekst(e.target.value)}
              placeholder={`Deel een herinnering aan ${data.naam}…`}
              rows={3}
              maxLength={1000}
              className="mt-2 w-full resize-none rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-100"
            />
            <input
              ref={berichtFotoInput}
              type="file"
              accept="image/*"
              onChange={kiesBerichtFoto}
              className="hidden"
            />
            {bFotoPreview ? (
              <div className="mt-2 flex items-center gap-3 rounded-xl border border-stone-200 bg-white px-3 py-2">
                <img
                  src={bFotoPreview}
                  alt=""
                  className="h-12 w-12 rounded-lg object-cover"
                />
                <span className="flex-1 text-[12px] text-stone-500">Foto toegevoegd</span>
                <button
                  type="button"
                  onClick={verwijderBerichtFoto}
                  className="text-[12px] text-stone-400 transition hover:text-rose-500"
                >
                  Weghalen
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => berichtFotoInput.current?.click()}
                className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-stone-300 bg-white/60 px-4 py-2.5 text-[13px] text-stone-500 transition hover:border-[#6aa9d6] hover:text-[#6aa9d6]"
              >
                <span className="text-base leading-none">+</span> Foto toevoegen (optioneel)
              </button>
            )}
            <button
              type="button"
              onClick={plaatsBericht}
              disabled={bezig || !bNaam.trim() || !bTekst.trim()}
              className="mt-2 w-full rounded-xl bg-[#6aa9d6] px-4 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-[#5a97c4] disabled:opacity-40"
            >
              {bezig ? "Even…" : "Plaatsen"}
            </button>
            {verstuurd && (
              <p className="mt-2 animate-fade-in text-center text-[13px] text-amber-700">
                Dank je wel. Je bericht wordt eerst door de maker bekeken en
                verschijnt daarna hier.
              </p>
            )}
            <p className="mt-2 text-center text-[11px] leading-relaxed text-stone-400">
              Berichten worden eerst bekeken voordat ze zichtbaar zijn.
            </p>
          </div>

          {/* Beheer: wachtrij met inline goedkeuren/weghalen */}
          {beheer && wachtend.length > 0 && (
            <div className="gp-print-verbergen mt-6">
              <p className="mb-2 text-center text-[13px] font-medium text-amber-700">
                {wachtend.length}{" "}
                {wachtend.length === 1
                  ? "herinnering wacht op jou"
                  : "herinneringen wachten op jou"}
              </p>
              <div className="space-y-3">
                {wachtend.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-2xl border border-amber-200 bg-amber-50/70 px-5 py-4 shadow-sm"
                  >
                    <BerichtInhoud b={b} onFotoClick={(url) => setGroot({ url, portret: false })} />
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => b.id && onKeur?.(b.id)}
                        className="flex-1 rounded-lg bg-[#6aa9d6] px-3 py-2 text-[13px] font-medium text-white transition hover:bg-[#5a97c4]"
                      >
                        Plaatsen
                      </button>
                      <button
                        type="button"
                        onClick={() => b.id && onVerwijder?.(b.id)}
                        className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-[13px] text-stone-500 transition hover:bg-stone-50"
                      >
                        Weghalen
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Zichtbare herinneringen (geen lege-staat-tekst als er nog geen zijn) */}
          {zichtbaar.length > 0 && (
            <div className="mt-6 space-y-3">
              {zichtbaar.map((b, i) => (
                <div
                  key={b.id ?? i}
                  className="rounded-2xl bg-white/80 px-5 py-4 shadow-sm ring-1 ring-stone-100"
                >
                  <BerichtInhoud b={b} onFotoClick={(url) => setGroot({ url, portret: false })} />
                  {beheer && b.id && (
                    <button
                      type="button"
                      onClick={() => onVerwijder?.(b.id!)}
                      className="gp-print-verbergen mt-2 text-[12px] text-stone-400 transition hover:text-rose-500"
                    >
                      Weghalen
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Delen: directe knoppen (alleen als de plek online/betaald is) */}
        {online && (
        <div className="gp-print-verbergen mt-12 px-6">
          <p className="mb-3.5 text-center text-[13px] text-stone-400">
            Deel deze plek
          </p>
          {/* Deelbericht: staat alvast klaar, mag aangepast worden. Gaat mee met
              WhatsApp, e-mail en het deelmenu (niet met Facebook/kopieer-link). */}
          <textarea
            value={deelBericht}
            onChange={(e) => setDeelBericht(e.target.value)}
            rows={3}
            maxLength={400}
            aria-label="Je deelbericht"
            className="mb-3.5 w-full resize-none rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-[13px] leading-relaxed text-stone-600 placeholder:text-stone-400 focus:border-[#6aa9d6] focus:outline-none focus:ring-2 focus:ring-[#dceaf6]"
          />

          {/* Rij 1: de apps. Instagram, Facebook, WhatsApp. */}
          <div className="flex items-center justify-center gap-3">
            {/* Instagram: geen directe deellink — link kopiëren + Instagram openen */}
            <button
              type="button"
              onClick={deelInstagram}
              aria-label="Delen via Instagram"
              className="gp-deel-knop"
            >
              <svg viewBox="0 0 24 24" className="h-[21px] w-[21px]">
                <defs>
                  <linearGradient id="gp-ig" x1="0" y1="1" x2="1" y2="0">
                    <stop offset="0%" stopColor="#feda75" />
                    <stop offset="35%" stopColor="#fa7e1e" />
                    <stop offset="62%" stopColor="#d62976" />
                    <stop offset="100%" stopColor="#962fbf" />
                  </linearGradient>
                </defs>
                <path
                  fill="url(#gp-ig)"
                  d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"
                />
              </svg>
            </button>
            {/* Facebook */}
            <a
              href={fbHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Delen via Facebook"
              className="gp-deel-knop"
            >
              <svg viewBox="0 0 24 24" className="h-[21px] w-[21px]" fill="#1877F2">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
            </a>
            {/* WhatsApp */}
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Delen via WhatsApp"
              className="gp-deel-knop"
            >
              <svg viewBox="0 0 24 24" className="h-[21px] w-[21px]" fill="#25D366">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.263.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.885-9.885 9.885M20.52 3.449C18.24 1.245 15.24 0 12.045 0 5.463 0 .104 5.359.101 11.892c0 2.096.549 4.142 1.595 5.945L0 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.582 0 11.941-5.359 11.944-11.893a11.821 11.821 0 00-3.487-8.413z" />
              </svg>
            </a>
          </div>

          {/* Rij 2: e-mail en link kopiëren */}
          <div className="mt-3 flex items-center justify-center gap-3">
            {/* E-mail */}
            <a href={mailHref} aria-label="Delen via e-mail" className="gp-deel-knop">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-[19px] w-[19px]"
              >
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="m22 7-10 6L2 7" />
              </svg>
            </a>
            {/* Link kopiëren */}
            <button
              type="button"
              onClick={kopieerLink}
              aria-label="Link kopiëren"
              className="gp-deel-knop"
            >
              {linkGekopieerd ? (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#6aa9d6"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-[19px] w-[19px]"
                >
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-[19px] w-[19px]"
                >
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                </svg>
              )}
            </button>
          </div>
          <p
            className={`mt-2.5 text-center text-[12px] text-[#6aa9d6] transition-opacity ${
              linkGekopieerd ? "opacity-100" : "opacity-0"
            }`}
          >
            Link gekopieerd
          </p>
        </div>
        )}

        {/* Afsluiter: logo onderaan, leidt naar het zelf maken van een gedenkplek */}
        <div className="gp-print-verbergen mt-14 flex flex-col items-center">
          <p className="text-center text-[11px] tracking-wide text-stone-300">
            Met zorg gemaakt op
          </p>
          <a
            href="/gedenkplek"
            aria-label="Maak ook een Troostplek"
            className="mt-3 flex flex-col items-center opacity-90 transition hover:opacity-100"
          >
            <img
              src="/images/benji-logo-2.png"
              alt="Talk To Benji"
              className="h-11 w-11 rounded-full shadow-sm"
            />
            <span className="mt-2.5 text-[13px] font-medium text-[#6aa9d6]">
              Maak ook een Troostplek
            </span>
          </a>
        </div>

        {/* Beheer: deze plek een jaar online houden (Troostplek-jaarmodel). */}
        {beheer && data.slug && (
          <div className="gp-print-verbergen mt-10 px-6">
            {data.betaaldTot && data.betaaldTot > Date.now() ? (
              <div className="mx-auto max-w-[360px] rounded-2xl border border-stone-200 bg-white/70 p-4 text-center">
                <p className="text-[13px] text-stone-500">
                  Deze plek staat online tot{" "}
                  <span className="font-medium text-stone-700">
                    {new Date(data.betaaldTot).toLocaleDateString("nl-NL", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </span>
                  .
                </p>
                <button
                  type="button"
                  onClick={() => { setBetaalModus("verleng"); setBetaalOpen(true); }}
                  className="mt-2 inline-block text-[13px] font-medium text-[#6aa9d6] hover:underline"
                >
                  Verleng met een jaar
                </button>
              </div>
            ) : data.online === false ? (
              <div className="mx-auto max-w-[360px] rounded-2xl border border-[#cfe0ef] bg-[#eef5fb] p-5 text-center">
                <p className="text-[14px] font-medium text-stone-700">
                  Deze plek is nu alleen voor jou zichtbaar
                </p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-stone-500">
                  Zet 'm online om te delen met familie en vrienden. Dat kost 12
                  euro voor een jaar. Aanmaken en invullen blijft gratis.
                </p>
                <button
                  type="button"
                  onClick={() => { setBetaalModus("online"); setBetaalOpen(true); }}
                  className="mt-3.5 inline-block rounded-xl bg-[#6aa9d6] px-5 py-2.5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-[#5a97c4]"
                >
                  Zet online en deel
                </button>
              </div>
            ) : (
              <div className="mx-auto max-w-[360px] rounded-2xl border border-stone-200 bg-white/70 p-5 text-center">
                <p className="text-[14px] leading-relaxed text-stone-600">
                  Wil je deze plek online houden? Houd de Troostplek een jaar
                  online voor 12 euro.
                </p>
                <button
                  type="button"
                  onClick={() => { setBetaalModus("online"); setBetaalOpen(true); }}
                  className="mt-3 inline-block rounded-xl bg-[#6aa9d6] px-5 py-2.5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-[#5a97c4]"
                >
                  Houd deze plek online
                </button>
              </div>
            )}
          </div>
        )}

        {/* Beheer: plek verwijderen (kleine prullenbak gecentreerd onderaan) */}
        {beheer && (
          <div className="gp-print-verbergen mt-10 flex flex-col items-center gap-4 px-6">
            {online && (
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white/70 px-5 py-2.5 text-[13px] font-medium text-stone-600 shadow-sm transition hover:bg-white hover:text-stone-800"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                >
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <path d="M7 10l5 5 5-5" />
                  <path d="M12 15V3" />
                </svg>
                Download als pdf
              </button>
            )}
            {onVerwijderPlek && (
              <button
                type="button"
                onClick={() => setBevestigVerwijder(true)}
                aria-label="Deze Troostplek verwijderen"
                className="inline-flex items-center gap-1.5 text-[12px] text-stone-400 transition hover:text-rose-500"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                >
                  <path d="M3 6h18" />
                  <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                  <path d="M10 11v6" />
                  <path d="M14 11v6" />
                </svg>
                Verwijderen
              </button>
            )}
          </div>
        )}

        {/* Bevestig-popup voor het verwijderen van de plek */}
        {bevestigVerwijder && onVerwijderPlek && (
          <div
            onClick={() => !verwijderBezig && setBevestigVerwijder(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xs rounded-2xl bg-white p-6 text-center shadow-2xl"
            >
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-500">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5"
                >
                  <path d="M3 6h18" />
                  <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                  <path d="M10 11v6" />
                  <path d="M14 11v6" />
                </svg>
              </div>
              <p style={serif} className="text-[18px] text-stone-800">
                Gedenkplek verwijderen?
              </p>
              <p className="mt-2 text-[13px] leading-relaxed text-stone-500">
                Dit kan niet ongedaan worden gemaakt. De naam komt daarna weer
                vrij.
              </p>
              <div className="mt-5 flex gap-2">
                <button
                  type="button"
                  disabled={verwijderBezig}
                  onClick={async () => {
                    setVerwijderBezig(true);
                    try {
                      await onVerwijderPlek();
                    } finally {
                      setVerwijderBezig(false);
                    }
                  }}
                  className="flex-1 rounded-lg bg-rose-500 px-3 py-2.5 text-[14px] font-medium text-white transition hover:bg-rose-600 disabled:opacity-70"
                >
                  {verwijderBezig ? "Verwijderen…" : "Verwijderen"}
                </button>
                <button
                  type="button"
                  disabled={verwijderBezig}
                  onClick={() => setBevestigVerwijder(false)}
                  className="flex-1 rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-[14px] text-stone-600 transition hover:bg-stone-50 disabled:opacity-70"
                >
                  Annuleren
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Vergrote foto (lightbox). De maker ziet hier het pennetje om te wijzigen. */}
        {groot && (
          <div
            onClick={() => setGroot(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6 backdrop-blur-sm"
          >
            <div className="relative" onClick={(e) => e.stopPropagation()}>
              {groot.url ? (
                <img
                  src={groot.url}
                  alt={groot.portret ? data.naam : ""}
                  className="max-h-[82vh] max-w-[88vw] rounded-2xl object-contain shadow-2xl"
                />
              ) : (
                <div
                  style={serif}
                  className="flex h-64 w-64 items-center justify-center rounded-2xl bg-stone-200 text-7xl text-stone-400"
                >
                  {data.naam.charAt(0)}
                </div>
              )}

              <button
                type="button"
                onClick={() => setGroot(null)}
                aria-label="Sluiten"
                className="absolute -right-3 -top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-stone-600 shadow-lg transition hover:text-stone-900"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                >
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>

              {groot.portret && beheer && onHoofdfotoWijzig && (
                <button
                  type="button"
                  onClick={() => hoofdfotoInput.current?.click()}
                  disabled={fotoBezig}
                  className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-white/95 px-4 py-2 text-[13px] font-medium text-stone-600 shadow-lg transition hover:text-[#6aa9d6] disabled:opacity-70"
                >
                  {fotoBezig ? (
                    <span className="block h-3.5 w-3.5 animate-spin rounded-full border-2 border-stone-300 border-t-[#6aa9d6]" />
                  ) : (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-4 w-4"
                    >
                      <path d="M12 20h9" />
                      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
                    </svg>
                  )}
                  {data.fotoUrl ? "Foto wijzigen" : "Foto kiezen"}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {betaalOpen && data.slug && (
        <BetaalPaneel
          plekSlug={data.slug}
          plekNaam={data.naam}
          prefillEmail={data.makerEmail}
          modus={betaalModus}
          onClose={() => setBetaalOpen(false)}
        />
      )}

      <style jsx>{`
        .gp-page {
          background: #e9edf2;
        }
        /* Download als pdf: de plek wordt een rustig troostboek. We verbergen de
           interactieve/beheer-onderdelen en laten de echte opmaak (hero, foto's,
           herinneringen) staan, met geforceerde kleuren zodat de lucht meeprint. */
        @media print {
          :global(body) {
            background: #ffffff !important;
          }
          .gp-print-verbergen {
            display: none !important;
          }
          .gp-page {
            background: #ffffff !important;
            display: block !important;
            padding: 0 !important;
          }
          .gp-root {
            max-width: none !important;
            width: 100% !important;
            min-height: auto !important;
            padding-bottom: 0 !important;
            border: none !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            overflow: visible !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
        .gp-deel-knop {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 46px;
          height: 46px;
          border-radius: 9999px;
          background: #ffffff;
          color: #8a94a3;
          box-shadow: 0 1px 4px rgba(80, 90, 110, 0.12);
          transition: transform 0.14s ease, box-shadow 0.14s ease;
        }
        .gp-deel-knop:hover {
          box-shadow: 0 4px 12px rgba(80, 90, 110, 0.2);
          transform: translateY(-1px);
        }
        .gp-deel-knop:active {
          transform: scale(0.93);
        }
        .gp-root {
          min-height: 100vh;
          background: linear-gradient(
            180deg,
            #faf7f2 0%,
            #f4f1ec 42%,
            #eef1f5 100%
          );
        }
        @media (min-width: 768px) {
          .gp-root {
            min-height: auto;
          }
        }
        /* Zachte lucht */
        .gp-sky {
          background: linear-gradient(
            180deg,
            #32507d 0%,
            #3d5c8a 18%,
            #507aa6 36%,
            #6b90b9 52%,
            #86a7cc 66%,
            #9fbdd8 76%,
            #b5cce1 84%,
            #cbdbe9 90%,
            #dde8ef 94%,
            #e9eef1 97%,
            #f3f2ef 99%,
            #faf7f2 100%
          );
        }
        /* Vervaagde wolken-/mistbank onderin: de lucht lost zacht op. */
        .gp-mist {
          position: absolute;
          left: -15%;
          right: -15%;
          bottom: -24px;
          height: 160px;
          pointer-events: none;
          background: radial-gradient(
              58% 82% at 28% 100%,
              rgba(250, 247, 242, 0.95),
              rgba(250, 247, 242, 0) 72%
            ),
            radial-gradient(
              56% 78% at 70% 100%,
              rgba(250, 247, 242, 0.9),
              rgba(250, 247, 242, 0) 72%
            ),
            radial-gradient(
              50% 70% at 50% 100%,
              rgba(250, 247, 242, 0.92),
              rgba(250, 247, 242, 0) 74%
            ),
            linear-gradient(
              180deg,
              rgba(250, 247, 242, 0) 0%,
              rgba(250, 247, 242, 0.55) 62%,
              rgba(250, 247, 242, 0.92) 100%
            );
          filter: blur(16px);
        }
        .gp-cloud {
          position: absolute;
          border-radius: 50%;
          background: radial-gradient(
            ellipse at center,
            rgba(176, 207, 234, 0.7) 0%,
            rgba(176, 207, 234, 0.38) 45%,
            rgba(176, 207, 234, 0) 72%
          );
          filter: blur(8px);
          pointer-events: none;
          animation: gp-drijf 32s ease-in-out infinite alternate;
        }
        .gp-cloud--1 {
          top: 96px;
          left: -30px;
          width: 200px;
          height: 66px;
        }
        .gp-cloud--2 {
          top: 134px;
          right: -20px;
          width: 168px;
          height: 56px;
          opacity: 0.85;
          animation-duration: 40s;
          animation-direction: alternate-reverse;
        }
        .gp-cloud--3 {
          top: 118px;
          left: 48px;
          width: 150px;
          height: 46px;
          opacity: 0.6;
          animation-duration: 46s;
        }
        @keyframes gp-drijf {
          from { transform: translateX(-8px); }
          to { transform: translateX(10px); }
        }
        @media (prefers-reduced-motion: reduce) {
          .gp-cloud { animation: none; }
        }
      `}</style>
    </div>
  );
}
