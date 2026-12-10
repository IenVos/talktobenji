"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const KEY = "ttb_troostplek_balk_weg";

// Smalle, vaste balk onderaan het scherm met de Troostplek-ingangen.
// Blijft in beeld tijdens scrollen. Wegklikken laat de balk niet verdwijnen, maar
// krimpt 'm tot een klein, onopvallend hartje-knopje rechtsonder ("Troostplek").
// Zo nagt de volle balk niet meer, maar kan iemand die 'm wegklikte er alsnog bij.
// De keuze wordt onthouden in localStorage.
export function TroostplekBalk() {
  // "laden" tot localStorage gelezen is (voorkomt flikker), daarna "balk" of "pil".
  const [modus, setModus] = useState<"laden" | "balk" | "pil">("laden");

  useEffect(() => {
    try {
      setModus(localStorage.getItem(KEY) === "1" ? "pil" : "balk");
    } catch {
      setModus("balk");
    }
  }, []);

  if (modus === "laden") return null;

  // Wegklikken: balk → klein knopje (onthouden).
  const naarPil = () => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {}
    setModus("pil");
  };

  // Heropenen vanuit het knopje: terug naar de volle balk (en weer "actief").
  const naarBalk = () => {
    try {
      localStorage.removeItem(KEY);
    } catch {}
    setModus("balk");
  };

  // ── Klein heropen-knopje nadat de balk is weggeklikt ──
  if (modus === "pil") {
    return (
      <button
        type="button"
        onClick={naarBalk}
        aria-label="Troostplek openen"
        className="fixed bottom-4 right-4 z-50 flex items-center gap-1.5 rounded-full border border-stone-300 bg-[#faf7f2] px-3.5 py-2 text-xs font-semibold text-stone-700 shadow-[0_3px_14px_rgba(0,0,0,0.14)] transition hover:bg-white"
      >
        <svg viewBox="0 0 20 20" fill="#6aa9d6" className="h-4 w-4">
          <path d="M10 18l-1.45-1.32C3.4 12.36 0 9.28 0 5.5 0 2.42 2.42 0 5.5 0 7.24 0 8.91.81 10 2.09 11.09.81 12.76 0 14.5 0 17.58 0 20 2.42 20 5.5c0 3.78-3.4 6.86-8.55 11.18L10 18z" />
        </svg>
        Troostplek
      </button>
    );
  }

  // ── Volle balk ──
  return (
    <>
      {/* Spacer zodat de vaste balk de footer niet bedekt */}
      <div aria-hidden className="h-28 sm:h-16" />

      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-stone-300 bg-[#faf7f2] shadow-[0_-4px_20px_rgba(0,0,0,0.10)]">
        <div className="relative mx-auto flex max-w-4xl flex-col items-center justify-center gap-2.5 px-12 py-3 text-center sm:flex-row sm:gap-5">
          <div className="leading-tight">
            <p className="text-[16px] font-bold text-stone-800">Maak een Troostplek</p>
            <p className="text-[12px] text-stone-500">Een warme plek online om te herinneren</p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <Link
              href="/gedenkplek"
              className="whitespace-nowrap rounded-lg bg-[#6aa9d6] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#5a97c4]"
            >
              Voor een huisdier
            </Link>
            <Link
              href="/gedenkplek-voor-een-dierbare"
              className="whitespace-nowrap rounded-lg border border-[#6aa9d6] bg-white px-4 py-2 text-xs font-semibold text-[#6aa9d6] transition hover:bg-[#f2f8fc]"
            >
              Voor een dierbare
            </Link>
          </div>

          <button
            type="button"
            onClick={naarPil}
            aria-label="Balk sluiten"
            className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full text-stone-400 transition hover:bg-stone-200 hover:text-stone-600 sm:right-3 sm:top-1/2 sm:-translate-y-1/2"
          >
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
              <path strokeLinecap="round" d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        </div>
      </div>
    </>
  );
}
