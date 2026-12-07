"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { fotoVerkleinen } from "./lib/fotoVerkleinen";
import { GedenkplekView, type GedenkplekData } from "./GedenkplekView";

export function GedenkplekLive({
  slug,
  sleutel: sleutelUrl,
}: {
  slug: string;
  sleutel?: string;
}) {
  // Beheer zonder aparte URL: op het apparaat van de maker wordt de gewone
  // pagina vanzelf de beheer-stand (sleutel in de browser onthouden).
  const [sleutel, setSleutel] = useState<string | undefined>(sleutelUrl);

  // Geen globaal site-menu op de plek-pagina (eigen footer-logo volstaat).
  useEffect(() => {
    document.documentElement.classList.add("gp-geen-menu");
    return () => document.documentElement.classList.remove("gp-geen-menu");
  }, []);

  useEffect(() => {
    const key = "gp-beheer-" + slug;
    try {
      if (sleutelUrl) {
        // Via de geheime link (bijv. uit de mail) binnengekomen: onthouden en
        // de sleutel uit de URL halen, zodat het verder de gewone pagina is.
        localStorage.setItem(key, sleutelUrl);
        window.history.replaceState(null, "", "/" + slug);
      } else {
        // Zijn we op dit apparaat de maker? Dan automatisch beheer-stand.
        const opgeslagen = localStorage.getItem(key);
        if (opgeslagen) setSleutel(opgeslagen);
      }
    } catch {
      /* localStorage kan geblokkeerd zijn: dan via de geheime link beheren */
    }
  }, [slug, sleutelUrl]);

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
  const genUpload = useMutation(api.gedenkplekken.generateUploadUrl);
  const wijzigHoofdfoto = useMutation(api.gedenkplekken.wijzigHoofdfoto);
  const wijzigHerinnering = useMutation(api.gedenkplekken.wijzigHerinnering);

  async function uploadFoto(file: File): Promise<string> {
    const blob = await fotoVerkleinen(file);
    const url = await genUpload();
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "image/jpeg" },
      body: blob,
    });
    if (!res.ok) throw new Error("Upload mislukt");
    const { storageId } = await res.json();
    return storageId as string;
  }

  const beheerActief = !!sleutel && !!beheerData;
  const bron = beheerActief ? beheerData : publiek;

  if (bron === undefined) return <LaadScherm />;
  if (bron === null) return <LaadScherm melding="Deze plek bestaat niet (meer)." />;

  const data: GedenkplekData = {
    slug,
    naam: bron.naam,
    type: bron.type,
    vanaf: bron.vanaf ?? undefined,
    tot: bron.tot ?? undefined,
    herinnering: bron.herinnering,
    fotoUrl: bron.fotoUrl,
    kaarsjesCount: bron.hartjes,
    betaaldTot: bron.betaaldTot ?? null,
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
      onBericht={async (naam, tekst, foto) => {
        const fotoStorageId = foto ? ((await uploadFoto(foto)) as any) : undefined;
        await plaatsBericht({ slug, naam, tekst, fotoStorageId });
      }}
      onHoofdfotoWijzig={async (foto) => {
        const id = (await uploadFoto(foto)) as any;
        await wijzigHoofdfoto({ slug, sleutel: sleutel!, hoofdfotoStorageId: id });
      }}
      onHerinneringWijzig={async (tekst) => {
        await wijzigHerinnering({ slug, sleutel: sleutel!, herinnering: tekst });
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
