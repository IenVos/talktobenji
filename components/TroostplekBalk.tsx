"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const KEY = "ttb_troostplek_balk_weg";

// Smalle, vaste balk onderaan het scherm met de Troostplek-ingangen.
// Blijft in beeld tijdens scrollen. Wegklikken wordt onthouden (localStorage),
// zodat de balk daarna niet meer terugkomt. Inhoud staat gecentreerd; op kleine
// schermen staat "Maak een Troostplek" netjes boven de knoppen.
export function TroostplekBalk() {
  const [zichtbaar, setZichtbaar] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(KEY) !== "1") setZichtbaar(true);
    } catch {
      setZichtbaar(true);
    }
  }, []);

  if (!zichtbaar) return null;

  const sluit = () => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {}
    setZichtbaar(false);
  };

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
            onClick={sluit}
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
