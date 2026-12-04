"use client";

import { useEffect, useRef, useState } from "react";
import { useConvexConnectionState } from "convex/react";

/**
 * Toont een melding wanneer er écht langdurig geen verbinding is met Convex.
 *
 * Convex sluit de WebSocket bij het wisselen van tab/app of na wat inactiviteit
 * (vooral op mobiel) en verbindt daarna vanzelf weer. Zonder marge zou de balk
 * bij elke korte herverbinding verschijnen terwijl het internet prima is. We
 * wachten daarom een paar seconden voordat we de melding tonen, en verbergen
 * 'm meteen zodra de verbinding terug is.
 */
const MARGE_MS = 8000;

export function ConnectionBanner() {
  const connectionState = useConvexConnectionState();
  const verbroken =
    connectionState.hasEverConnected && !connectionState.isWebSocketConnected;

  const [toon, setToon] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (verbroken) {
      // Pas tonen als de verbinding MARGE_MS lang weg blijft.
      if (timer.current === null) {
        timer.current = window.setTimeout(() => setToon(true), MARGE_MS);
      }
    } else {
      // Weer verbonden: teller resetten en meteen verbergen.
      if (timer.current !== null) {
        window.clearTimeout(timer.current);
        timer.current = null;
      }
      setToon(false);
    }
    return () => {
      if (timer.current !== null) {
        window.clearTimeout(timer.current);
        timer.current = null;
      }
    };
  }, [verbroken]);

  if (!toon) return null;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-[9998] px-4 py-3 bg-amber-500 text-amber-950 text-sm text-center shadow-[0_-2px_8px_rgba(0,0,0,0.15)]"
      style={{ paddingBottom: "max(0.75rem, calc(0.5rem + env(safe-area-inset-bottom)))" }}
      role="alert"
    >
      <span className="font-medium">Geen verbinding.</span>{" "}
      Controleer je internet en vernieuw de pagina.
    </div>
  );
}
