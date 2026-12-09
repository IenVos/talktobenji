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
  // Pas tonen nadat we localStorage hebben gecontroleerd: zo ziet de maker nooit
  // kort het "nog niet online"-scherm flitsen voor de beheer-stand laadt.
  const [gecontroleerd, setGecontroleerd] = useState(false);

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
    setGecontroleerd(true);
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

  // Wacht tot de maker-check klaar is (localStorage) en, als er een sleutel is,
  // tot de beheer-stand geladen is. Zo flitst het "nog niet online"-scherm niet.
  if (!gecontroleerd) return <LaadScherm />;
  if (sleutel && beheerData === undefined) return <LaadScherm />;

  // Bezoeker (geen geldige beheersleutel): alleen de publieke query telt.
  if (!beheerActief) {
    if (publiek === undefined) return <LaadScherm />;
    if (publiek === null) return <LaadScherm melding="Deze plek bestaat niet (meer)." />;
    // Deel-slot: plek is nog niet online (nog niet betaald).
    if (publiek.online === false) return <NogNietOnline naam={publiek.naam} />;
  }

  const bron = beheerActief ? beheerData : publiek;
  if (bron === undefined) return <LaadScherm />;
  if (bron === null) return <LaadScherm melding="Deze plek bestaat niet (meer)." />;
  // De beheer-bron kan het minimale {online:false}-vormpje zijn als de publieke
  // query dat teruggaf; bij beheer gebruiken we altijd beheerData (volledige plek).
  if (!("berichten" in bron)) return <LaadScherm />;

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
    online: bron.online,
    makerEmail: (bron as any).makerEmail ?? undefined,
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

/** Deel-slot: de plek bestaat wel, maar is nog niet online (nog niet betaald).
 *  Bezoekers zien geen inhoud, alleen deze rustige melding. */
function NogNietOnline({ naam }: { naam?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-[#faf7f2] to-[#eef1f5] px-8 text-center">
      <p
        style={{
          fontFamily:
            '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif',
        }}
        className="text-[22px] text-stone-600"
      >
        {naam
          ? `De Troostplek voor ${naam} is nog niet online`
          : "Deze Troostplek is nog niet online"}
      </p>
      <p className="mt-3 max-w-[300px] text-[14px] leading-relaxed text-stone-400">
        De maker is deze plek nog aan het maken. Hij is binnenkort te zien.
      </p>
      <a
        href="/gedenkplek"
        className="mt-8 text-[13px] font-medium text-[#6aa9d6] transition hover:underline"
      >
        Maak ook een Troostplek
      </a>
    </div>
  );
}
