"use client";

import { useEffect, useRef, useState } from "react";
import { HartLoslaten } from "./HartLoslaten";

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

/** Vaste pseudo-random plek/ritme per sterretje (stabiel tussen renders). */
function sterPositie(i: number) {
  const a = Math.sin((i + 1) * 12.9898) * 43758.5453;
  const b = Math.sin((i + 1) * 78.233) * 12543.123;
  const fx = a - Math.floor(a);
  const fy = b - Math.floor(b);
  return {
    left: 5 + fx * 90, // 5–95%
    top: 5 + fy * 66, // 5–71% van de lucht
    size: 7 + Math.round(fx * 7), // 7–14px
    dur: 2.4 + fx * 2.8, // twinkel-duur 2.4–5.2s
    delay: fy * 3, // 0–3s versprongen
  };
}

/** De lucht met twinkelende sterretjes: één per losgelaten hartje. */
function Sterrenhemel({ aantal }: { aantal: number }) {
  const n = Math.min(Math.max(aantal, 0), 80);
  return (
    <div className="gp-sterren" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => {
        const p = sterPositie(i);
        return (
          <span
            key={i}
            className="gp-ster"
            style={
              {
                left: `${p.left}%`,
                top: `${p.top}%`,
                width: p.size,
                height: p.size,
                ["--tw-dur" as any]: `${p.dur}s`,
                ["--tw-delay" as any]: `${p.delay}s`,
              } as React.CSSProperties
            }
          >
            <svg viewBox="0 0 24 24" width="100%" height="100%">
              <path
                d="M12 2.5 L13.7 10.3 L21.5 12 L13.7 13.7 L12 21.5 L10.3 13.7 L2.5 12 L10.3 10.3 Z"
                fill="#fffdf2"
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
          animation-duration: 0.8s, var(--tw-dur);
          animation-timing-function: ease-out, ease-in-out;
          animation-iteration-count: 1, infinite;
          animation-fill-mode: both, none;
          animation-delay: 0s, calc(0.8s + var(--tw-delay));
        }
        @keyframes gp-ster-in {
          0% {
            opacity: 0;
            transform: translate(-50%, calc(-50% + 30px)) scale(0.2) rotate(-20deg);
          }
          70% {
            opacity: 1;
            transform: translate(-50%, -50%) scale(1.3) rotate(4deg);
          }
          100% {
            opacity: 0.9;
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

function BerichtInhoud({ b }: { b: GedenkBericht }) {
  return (
    <>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[14px] font-semibold text-stone-700">{b.naam}</span>
        <span className="shrink-0 text-[11px] text-stone-400">
          {tijdGeleden(b.aangemaakt)}
        </span>
      </div>
      <p className="mt-1.5 whitespace-pre-line text-[14px] leading-relaxed text-stone-600">
        {b.tekst}
      </p>
      {b.fotoUrl && (
        <img src={b.fotoUrl} alt="" className="mt-3 w-full rounded-xl object-cover" />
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
}: {
  data: GedenkplekData;
  onHartje?: () => Promise<void> | void;
  onBericht?: (naam: string, tekst: string, foto?: File | null) => Promise<void> | void;
  beheer?: boolean;
  onKeur?: (id: string) => Promise<void> | void;
  onVerwijder?: (id: string) => Promise<void> | void;
  onVerwijderPlek?: () => Promise<void> | void;
  onHoofdfotoWijzig?: (foto: File) => Promise<void> | void;
}) {
  const [bNaam, setBNaam] = useState("");
  const [bTekst, setBTekst] = useState("");
  const [bFoto, setBFoto] = useState<File | null>(null);
  const [bFotoPreview, setBFotoPreview] = useState<string | null>(null);
  const [bezig, setBezig] = useState(false);
  const [verstuurd, setVerstuurd] = useState(false);
  const [fotoBezig, setFotoBezig] = useState(false);
  const [fotoGroot, setFotoGroot] = useState(false);
  const hoofdfotoInput = useRef<HTMLInputElement>(null);

  // Aantal losgelaten hartjes = aantal sterretjes aan de hemel. Optimistisch
  // ophogen bij een tik; de server-telling (reactief) haalt het in.
  const [hartCount, setHartCount] = useState(data.kaarsjesCount);
  useEffect(() => {
    setHartCount((c) => Math.max(c, data.kaarsjesCount));
  }, [data.kaarsjesCount]);
  const berichtFotoInput = useRef<HTMLInputElement>(null);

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

  async function deel() {
    // Altijd de schone publieke URL delen, nooit de beheersleutel.
    const url =
      typeof window !== "undefined"
        ? data.slug
          ? `${window.location.origin}/${data.slug}`
          : window.location.href.split("?")[0]
        : "";
    try {
      if (navigator.share) {
        await navigator.share({
          title: `Gedenkplek voor ${data.naam}`,
          url,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
      }
    } catch {
      /* gebruiker annuleerde: niets doen */
    }
  }

  return (
    <div className="gp-page min-h-screen w-full md:flex md:justify-center md:py-10 md:px-4">
      <div className="gp-root relative w-full max-w-[460px] pb-16 md:overflow-hidden md:rounded-[2.75rem] md:border md:border-stone-200/70 md:shadow-[0_22px_70px_rgba(80,90,110,0.2)]">
        {/* Hero: zachte lucht als sfeerachtergrond + portret in cirkel */}
        <div className="relative h-[244px] w-full overflow-hidden">
          <div className="gp-sky absolute inset-0" />
          <div className="gp-cloud gp-cloud--1" />
          <div className="gp-cloud gp-cloud--2" />
          <div className="gp-cloud gp-cloud--3" />
          {/* elk losgelaten hartje is een sterretje dat blijft twinkelen */}
          <Sterrenhemel aantal={hartCount} />
          {/* vloeiend naar de warme achtergrond eronder */}
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#faf7f2]" />
        </div>

        <div className="relative z-10 -mt-24 px-6 text-center">
          <button
            type="button"
            onClick={() => setFotoGroot(true)}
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

        {/* Herinnering */}
        {data.herinnering && (
          <div className="mt-8 px-6">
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
            </div>
          </div>
        )}

        {/* Hartje loslaten */}
        <div className="mt-12 px-6">
          <HartLoslaten
            count={hartCount}
            onLosgelaten={() => {
              setHartCount((c) => c + 1);
              return onHartje?.();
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
          <p className="mt-1 text-center text-[13px] text-stone-400">
            Laat een herinnering of een lief woord achter
          </p>

          {/* Formulier */}
          <div className="mt-6 rounded-2xl bg-white/70 p-4 shadow-sm ring-1 ring-stone-100">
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
            <div className="mt-6">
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
                    <BerichtInhoud b={b} />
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

          {/* Zichtbare herinneringen */}
          <div className="mt-6 space-y-3">
            {zichtbaar.length === 0 ? (
              <p className="py-6 text-center text-[14px] text-stone-400">
                Nog geen herinneringen. Wees de eerste.
              </p>
            ) : (
              zichtbaar.map((b, i) => (
                <div
                  key={b.id ?? i}
                  className="rounded-2xl bg-white/80 px-5 py-4 shadow-sm ring-1 ring-stone-100"
                >
                  <BerichtInhoud b={b} />
                  {beheer && b.id && (
                    <button
                      type="button"
                      onClick={() => onVerwijder?.(b.id!)}
                      className="mt-2 text-[12px] text-stone-400 transition hover:text-rose-500"
                    >
                      Weghalen
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Deelknop */}
        <div className="mt-12 px-6">
          <button
            type="button"
            onClick={deel}
            className="w-full rounded-full border border-stone-200 bg-white/60 px-6 py-3.5 text-sm font-medium text-[#6aa9d6] shadow-sm transition hover:bg-white active:scale-[0.99]"
          >
            Deel deze plek
          </button>
        </div>

        {/* Afsluiter: logo onderaan, leidt naar het zelf maken van een gedenkplek */}
        <div className="mt-14 flex flex-col items-center">
          <p className="text-center text-[11px] tracking-wide text-stone-300">
            Met zorg gemaakt op Talk To Benji
          </p>
          <a
            href="/gedenkplek"
            aria-label="Maak ook een gedenkplek"
            className="mt-3 flex flex-col items-center opacity-90 transition hover:opacity-100"
          >
            <img
              src="/images/benji-logo-2.png"
              alt="Talk To Benji"
              className="h-11 w-11 rounded-full shadow-sm"
            />
            <span className="mt-2.5 text-[13px] font-medium text-[#6aa9d6]">
              Maak ook een gedenkplek
            </span>
          </a>
        </div>

        {/* Beheer: plek verwijderen (helemaal onderaan, onopvallend) */}
        {beheer && onVerwijderPlek && (
          <div className="mt-10 px-6 text-center">
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    "Weet je zeker dat je deze gedenkplek verwijdert? Dit kan niet ongedaan worden gemaakt."
                  )
                ) {
                  void onVerwijderPlek();
                }
              }}
              className="text-[12px] text-stone-400 underline transition hover:text-rose-500"
            >
              Deze gedenkplek verwijderen
            </button>
          </div>
        )}

        {/* Vergrote foto (lightbox). De maker ziet hier het pennetje om te wijzigen. */}
        {fotoGroot && (
          <div
            onClick={() => setFotoGroot(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6 backdrop-blur-sm"
          >
            <div className="relative" onClick={(e) => e.stopPropagation()}>
              {data.fotoUrl ? (
                <img
                  src={data.fotoUrl}
                  alt={data.naam}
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
                onClick={() => setFotoGroot(false)}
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

              {beheer && onHoofdfotoWijzig && (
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

      <style jsx>{`
        .gp-page {
          background: #e9edf2;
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
            #8ebbe8 0%,
            #a7cbee 32%,
            #c7def2 60%,
            #e4eef1 85%,
            #faf7f2 100%
          );
        }
        .gp-cloud {
          position: absolute;
          border-radius: 50%;
          background: radial-gradient(
            ellipse at center,
            rgba(255, 255, 255, 0.9) 0%,
            rgba(255, 255, 255, 0.5) 45%,
            rgba(255, 255, 255, 0) 72%
          );
          filter: blur(7px);
          pointer-events: none;
          animation: gp-drijf 32s ease-in-out infinite alternate;
        }
        .gp-cloud--1 {
          top: 26px;
          left: -30px;
          width: 200px;
          height: 72px;
        }
        .gp-cloud--2 {
          top: 72px;
          right: -20px;
          width: 168px;
          height: 60px;
          opacity: 0.85;
          animation-duration: 40s;
          animation-direction: alternate-reverse;
        }
        .gp-cloud--3 {
          top: 128px;
          left: 48px;
          width: 150px;
          height: 48px;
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
