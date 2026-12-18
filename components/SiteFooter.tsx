"use client";

import { useState } from "react";
import Link from "next/link";
import { Lock, AlertTriangle } from "lucide-react";
import { ErvaringenTrigger } from "./ErvaringenPopup";

export function SiteFooter({ variant, compact }: { variant?: "light" | "dark"; compact?: boolean }) {
  const [popup, setPopup] = useState<"lock" | "warning" | null>(null);

  return (
    <footer className={`bg-primary-900 px-4 text-center ${compact ? "py-3" : "py-8"}`}>
      {!compact && (
        <p className="text-[11px] text-white/50 mb-4 max-w-xl mx-auto leading-relaxed">
          Zit je in een crisis of denk je aan zelfmoord? Bel 113 Zelfmoordpreventie:{" "}
          <a href="tel:08000113" className="underline underline-offset-2 hover:text-white/80 transition-colors">
            0800-0113
          </a>{" "}
          (gratis, dag en nacht) of kijk op{" "}
          <a href="https://www.113.nl" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-white/80 transition-colors">
            113.nl
          </a>
          . In België: Zelfmoordlijn{" "}
          <a href="tel:1813" className="underline underline-offset-2 hover:text-white/80 transition-colors">
            1813
          </a>
          . Bij direct gevaar:{" "}
          <a href="tel:112" className="underline underline-offset-2 hover:text-white/80 transition-colors">
            112
          </a>
          .
        </p>
      )}
      <div className="flex items-center justify-center gap-4 flex-wrap">
        {!compact && (
          <>
            <Link href="/talk-to-people" className="text-xs text-white/50 hover:text-white/80 transition-colors">
              Talk To People
            </Link>
            <Link href="/blog" className="text-xs text-white/50 hover:text-white/80 transition-colors">
              Blog
            </Link>
            <Link href="/over-ien" className="text-xs text-white/50 hover:text-white/80 transition-colors">
              Over Ien
            </Link>
            <ErvaringenTrigger className="text-xs text-white/50 hover:text-white/80 transition-colors cursor-pointer">
              Ervaringen
            </ErvaringenTrigger>
          </>
        )}
        <Link href="/contact" className="text-xs text-white/50 hover:text-white/80 transition-colors">
          Contact
        </Link>

        {/* Slot-icoontje */}
        <div className="relative">
          <button
            onClick={() => setPopup(popup === "lock" ? null : "lock")}
            className="text-amber-400 hover:text-amber-300 transition-colors p-1"
            aria-label="Privacy"
          >
            <Lock size={12} />
          </button>
          {popup === "lock" && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setPopup(null)} />
              <div className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-white text-gray-700 text-xs px-3 py-2 rounded-lg shadow-lg z-50" style={{ whiteSpace: "nowrap" }}>
                Gesprekken zijn privé en beveiligd.
                <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-white" />
              </div>
            </>
          )}
        </div>

        {/* Driehoek-icoontje */}
        <div className="relative">
          <button
            onClick={() => setPopup(popup === "warning" ? null : "warning")}
            className="text-amber-400 hover:text-amber-300 transition-colors p-1"
            aria-label="Disclaimer"
          >
            <AlertTriangle size={12} />
          </button>
          {popup === "warning" && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setPopup(null)} />
              <div className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-white text-gray-700 text-xs px-3 py-2 rounded-lg shadow-lg z-50" style={{ whiteSpace: "nowrap" }}>
                Geen vervanging van professionele hulp.
                <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-white" />
              </div>
            </>
          )}
        </div>
      </div>

      {!compact && <p className="text-[10px] text-white/40 mt-1">© Talk To Benji · {new Date().getFullYear()}</p>}
    </footer>
  );
}
