"use client";

import { useEffect } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { GedenkplekView, type GedenkplekData } from "./GedenkplekView";

export function GedenkplekLive({ slug, sleutel }: { slug: string; sleutel?: string }) {
  // Geen globaal site-menu op de plek-pagina (eigen footer-logo volstaat).
  useEffect(() => {
    document.documentElement.classList.add("gp-geen-menu");
    return () => document.documentElement.classList.remove("gp-geen-menu");
  }, []);

  const beheerData = useQuery(
    api.gedenkplekken.getBeheer,
    sleutel ? { slug, sleutel } : "skip"
  );
  const publiek = useQuery(api.gedenkplekken.getBySlug, { slug });

  const laatHartjeLos = useMutation(api.gedenkplekken.laatHartjeLos);
  const plaatsBericht = useMutation(api.gedenkplekken.plaatsBericht);
  const keurGoed = useMutation(api.gedenkplekken.keurBerichtGoed);
  const verwijder = useMutation(api.gedenkplekken.verwijderBericht);
  const verwijderPlek = useMutation(api.gedenkplekken.verwijderPlek);

  const beheerActief = !!sleutel && !!beheerData;
  const bron = beheerActief ? beheerData : publiek;

  if (bron === undefined) return <LaadScherm />;
  if (bron === null) return <LaadScherm melding="Deze plek bestaat niet (meer)." />;

  const data: GedenkplekData = {
    naam: bron.naam,
    type: bron.type,
    vanaf: bron.vanaf ?? undefined,
    tot: bron.tot ?? undefined,
    herinnering: bron.herinnering,
    fotoUrl: bron.fotoUrl,
    kaarsjesCount: bron.hartjes,
    berichten: bron.berichten.map((b) => ({
      id: b.id,
      naam: b.naam,
      tekst: b.tekst,
      fotoUrl: b.fotoUrl,
      goedgekeurd: b.goedgekeurd,
      aangemaakt: b.aangemaakt,
    })),
  };

  return (
    <GedenkplekView
      data={data}
      beheer={beheerActief}
      onHartje={() => {
        void laatHartjeLos({ slug });
      }}
      onBericht={async (naam, tekst) => {
        await plaatsBericht({ slug, naam, tekst });
      }}
      onKeur={async (id) => {
        await keurGoed({ berichtId: id as any, sleutel: sleutel! });
      }}
      onVerwijder={async (id) => {
        await verwijder({ berichtId: id as any, sleutel: sleutel! });
      }}
      onVerwijderPlek={async () => {
        await verwijderPlek({ slug, sleutel: sleutel! });
        window.location.href = "/gedenkplek";
      }}
    />
  );
}

function LaadScherm({ melding }: { melding?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-[#faf7f2] to-[#eef1f5] px-6">
      <p className="text-center text-[15px] text-stone-400">
        {melding ?? "Even laden…"}
      </p>
    </div>
  );
}
