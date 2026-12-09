"use client";

import { useEffect, useRef, useState } from "react";

type ZwevHart = { id: number; x: number; drift: number; dur: number; scale: number };

/**
 * Tik op het hart: er dwarrelt een klein hartje omhoog en de teller loopt op.
 * Per apparaat begrensd (standaard max 2 keer per plek, onthouden in localStorage),
 * zodat niemand de teller kan opblazen. Op een echte plek geef je `slug` mee voor
 * die begrenzing; zonder slug (bijv. de voorbeeldpagina) mag je vrij blijven tikken.
 */
export function HartLoslaten({
  count,
  onLosgelaten,
  slug,
  max = 2,
}: {
  count: number;
  onLosgelaten?: () => Promise<void> | void;
  slug?: string;
  max?: number;
}) {
  const [harten, setHarten] = useState<ZwevHart[]>([]);
  const idRef = useRef(0);

  // Hoe vaak gaf dit apparaat al een hartje aan deze plek? Pas na mount lezen
  // (localStorage bestaat niet tijdens server-rendering).
  const begrensd = !!slug;
  const sleutel = "gp-hart-" + slug;
  const [gegeven, setGegeven] = useState(0);
  useEffect(() => {
    if (!begrensd) return;
    try {
      const n = parseInt(localStorage.getItem(sleutel) || "0", 10);
      if (!Number.isNaN(n)) setGegeven(n);
    } catch {
      /* localStorage geblokkeerd: dan maar onbegrensd op dit apparaat */
    }
  }, [sleutel, begrensd]);

  const opIsOp = begrensd && gegeven >= max;

  function laatLos() {
    if (opIsOp) return;
    if (begrensd) {
      const n = gegeven + 1;
      setGegeven(n);
      try {
        localStorage.setItem(sleutel, String(n));
      } catch {
        /* niets */
      }
    }
    const id = idRef.current++;
    const nieuw: ZwevHart = {
      id,
      x: Math.random() * 30 - 15,
      drift: Math.random() * 44 - 22,
      dur: 3.0 + Math.random() * 1.2,
      scale: 0.7 + Math.random() * 0.5,
    };
    setHarten((h) => [...h, nieuw]);
    if (onLosgelaten) void onLosgelaten();
    window.setTimeout(() => {
      setHarten((h) => h.filter((x) => x.id !== id));
    }, nieuw.dur * 1000 + 150);
  }

  return (
    <div className="hl-wrap">
      {/* opstijgende hartjes (korte dwarrel, net boven de knop) */}
      <div className="hl-stage" aria-hidden="true">
        {harten.map((h) => (
          <span
            key={h.id}
            className="hl-float"
            style={
              {
                left: `calc(50% + ${h.x}px)`,
                ["--drift" as any]: `${h.drift}px`,
                ["--dur" as any]: `${h.dur}s`,
                ["--s" as any]: h.scale,
              } as React.CSSProperties
            }
          >
            <Hart size={24} />
          </span>
        ))}
      </div>

      {/* de knop zelf */}
      <button
        type="button"
        onClick={laatLos}
        disabled={opIsOp}
        aria-label="Laat een hartje los"
        className="hl-knop"
      >
        <Hart size={38} />
      </button>

      <p className="mt-5 text-center text-[15px] leading-relaxed text-stone-600">
        <span className="font-semibold text-stone-800">{count}</span>{" "}
        {count === 1 ? "hartje losgelaten" : "hartjes losgelaten"}
      </p>
      {opIsOp ? (
        <p className="mt-1 text-center text-[13px] text-stone-400">
          Je hartje straalt nu als ster aan de hemel 🤍
        </p>
      ) : (
        <p className="mt-1 text-center text-[13px] text-stone-400">
          Laat een hartje los, dan verschijnt er weer een ster aan de hemel
        </p>
      )}

      <style jsx>{`
        .hl-wrap {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
        }
        /* De hartjes dwarrelen helemaal naar boven, langs de foto. */
        .hl-stage {
          position: absolute;
          bottom: 42px;
          height: 0;
          left: 0;
          right: 0;
          pointer-events: none;
        }
        .hl-knop {
          width: 78px;
          height: 78px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 9999px;
          background: radial-gradient(circle at 50% 36%, #ffffff 0%, #fff1ec 68%, #ffe3d7 100%);
          box-shadow: 0 6px 18px rgba(221, 128, 86, 0.24),
            inset 0 1px 2px rgba(255, 255, 255, 0.9);
          transition: transform 0.14s ease, box-shadow 0.14s ease;
          animation: hl-adem 3.2s ease-in-out infinite;
          cursor: pointer;
        }
        .hl-knop:hover {
          box-shadow: 0 8px 22px rgba(221, 128, 86, 0.34);
        }
        .hl-knop:active {
          transform: scale(0.9);
        }
        .hl-knop:disabled {
          opacity: 0.45;
          cursor: default;
          animation: none;
          box-shadow: inset 0 1px 2px rgba(255, 255, 255, 0.9);
        }
        .hl-knop:disabled:hover {
          box-shadow: inset 0 1px 2px rgba(255, 255, 255, 0.9);
        }
        .hl-float {
          position: absolute;
          bottom: 0;
          will-change: transform, opacity;
          animation: hl-dwarrel var(--dur) ease-out forwards;
        }
        @keyframes hl-dwarrel {
          0% {
            transform: translate(0, 0) scale(calc(var(--s) * 0.5)) rotate(0deg);
            opacity: 0;
          }
          10% {
            opacity: 1;
          }
          45% {
            transform: translate(calc(var(--drift) * 0.7), -190px)
              scale(var(--s)) rotate(-8deg);
            opacity: 1;
          }
          80% {
            transform: translate(calc(var(--drift) * 1.1), -330px)
              scale(var(--s)) rotate(6deg);
            opacity: 0.85;
          }
          100% {
            transform: translate(var(--drift), -420px)
              scale(calc(var(--s) * 0.8)) rotate(-3deg);
            opacity: 0;
          }
        }
        @keyframes hl-adem {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.05); }
        }
        @media (prefers-reduced-motion: reduce) {
          .hl-knop { animation: none; }
        }
      `}</style>
    </div>
  );
}

/** Vol, zacht hartje met warm kleurverloop en een subtiele glans. */
function Hart({ size = 34 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      style={{ display: "block", filter: "drop-shadow(0 1px 1px rgba(200,95,60,0.28))" }}
    >
      <defs>
        <linearGradient id="hlHeartGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffb49c" />
          <stop offset="55%" stopColor="#fb8763" />
          <stop offset="100%" stopColor="#f26a45" />
        </linearGradient>
      </defs>
      <path
        fill="url(#hlHeartGrad)"
        d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
      />
      {/* zachte glans linksboven */}
      <ellipse cx="8.6" cy="8" rx="2.1" ry="1.4" fill="#ffffff" opacity="0.4" transform="rotate(-28 8.6 8)" />
    </svg>
  );
}
