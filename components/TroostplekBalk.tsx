"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const KEY = "ttb_troostplek_balk_weg";

const serif = {
  fontFamily:
    '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, Cambria, "Times New Roman", serif',
};

// Smalle, vaste balk onderaan het scherm met de Troostplek-ingangen.
// Blijft in beeld tijdens scrollen. Wegklikken wordt onthouden (localStorage),
// zodat de balk daarna niet meer terugkomt.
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
      <div aria-hidden className="h-16" />

      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-stone-200 bg-[#faf7f2]/95 shadow-[0_-2px_12px_rgba(0,0,0,0.06)] backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 flex-col leading-tight">
            <span style={serif} className="text-[15px] text-stone-800">
              Maak een Troostplek
            </span>
            <span className="hidden text-[12px] text-stone-500 sm:block">
              Een warme plek online om te herinneren
            </span>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/gedenkplek"
              className="whitespace-nowrap rounded-lg bg-[#6aa9d6] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#5a97c4]"
            >
              Voor een huisdier
            </Link>
            <Link
              href="/gedenkplek-voor-een-dierbare"
              className="whitespace-nowrap rounded-lg border border-[#6aa9d6] bg-white px-3.5 py-2 text-xs font-semibold text-[#6aa9d6] transition hover:bg-[#f2f8fc]"
            >
              Voor een dierbare
            </Link>
            <button
              type="button"
              onClick={sluit}
              aria-label="Balk sluiten"
              className="ml-1 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-stone-400 transition hover:bg-stone-200 hover:text-stone-600"
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
                <path strokeLinecap="round" d="M5 5l10 10M15 5L5 15" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
