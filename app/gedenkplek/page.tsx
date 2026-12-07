"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { fotoVerkleinen } from "@/components/gedenkplek/lib/fotoVerkleinen";
import { GedenkplekView } from "@/components/gedenkplek/GedenkplekView";
import { demoStorm } from "@/components/gedenkplek/demoStorm";

const serif = {
  fontFamily:
    '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, Cambria, "Times New Roman", serif',
};

const BASIS_URL = "talktobenji.com/";

export default function MaakGedenkplekPage() {
  const maakPlek = useMutation(api.gedenkplekken.maakPlek);
  const genUpload = useMutation(api.gedenkplekken.generateUploadUrl);

  const [type, setType] = useState<"huisdier" | "mens">("huisdier");
  const [naam, setNaam] = useState("");
  const [slugBewerkt, setSlugBewerkt] = useState(false);
  const [slug, setSlug] = useState("");
  const [vanaf, setVanaf] = useState("");
  const [tot, setTot] = useState("");
  const [herinnering, setHerinnering] = useState("");
  const [zichtbaarheid, setZichtbaarheid] = useState<"link" | "openbaar">("link");
  const [email, setEmail] = useState("");

  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const fotoInput = useRef<HTMLInputElement>(null);

  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const [resultaat, setResultaat] = useState<{ slug: string; beheertoken: string } | null>(null);
  // Standaard zie je eerst het voorbeeld (Storm); "maken" toont het formulier.
  const [fase, setFase] = useState<"intro" | "maken">("intro");

  // Slug volgt de naam, tenzij de maker 'm zelf heeft aangepast.
  useEffect(() => {
    if (!slugBewerkt) setSlug(naam);
  }, [naam, slugBewerkt]);

  const slugCheck = useQuery(
    api.gedenkplekken.slugCheck,
    slug.trim() ? { gewenst: slug } : "skip"
  );

  function kiesFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setFotoFile(f);
    setFotoPreview(URL.createObjectURL(f));
  }

  async function uploadFoto(file: File): Promise<string | undefined> {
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

  async function verstuur() {
    setFout(null);
    if (!naam.trim()) return setFout("Vul een naam in.");
    if (!herinnering.trim()) return setFout("Schrijf een herinnering.");
    if (!email.trim())
      return setFout("Vul je e-mailadres in, dan sturen we je de link naar je plek.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      return setFout("Controleer je e-mailadres.");
    setBezig(true);
    try {
      let hoofdfotoStorageId: string | undefined;
      if (fotoFile) hoofdfotoStorageId = await uploadFoto(fotoFile);
      const res = await maakPlek({
        type,
        naam,
        gewensteSlug: slug || naam,
        vanaf: vanaf || undefined,
        tot: tot || undefined,
        herinnering,
        hoofdfotoStorageId: hoofdfotoStorageId as any,
        zichtbaarheid,
        makerEmail: email || undefined,
      });
      // Onthoud op dit apparaat dat jij de maker bent → de gewone plek-pagina
      // wordt hier vanzelf de beheer-stand, zonder aparte link.
      try {
        localStorage.setItem("gp-beheer-" + res.slug, res.beheertoken);
      } catch {
        /* localStorage geblokkeerd: beheren kan dan via de reservelink */
      }
      setResultaat(res);
    } catch (e: any) {
      setFout(e?.message || "Er ging iets mis. Probeer het opnieuw.");
    } finally {
      setBezig(false);
    }
  }

  if (resultaat) {
    return <KlaarScherm slug={resultaat.slug} beheertoken={resultaat.beheertoken} />;
  }

  if (fase === "intro") {
    return (
      <Intro
        onStart={() => {
          setFase("maken");
          if (typeof window !== "undefined") window.scrollTo({ top: 0 });
        }}
      />
    );
  }

  const slugWeergave = (slugCheck?.slug || "").trim();

  return (
    <main className="min-h-screen bg-gradient-to-b from-[#faf7f2] to-[#eef1f5] px-5 py-10">
      <div className="mx-auto max-w-[460px]">
        <h1 style={serif} className="text-center text-[30px] text-stone-800">
          Maak een Troostplek
        </h1>
        <p className="mx-auto mt-2 max-w-[360px] text-center text-[15px] leading-relaxed text-stone-500 [text-wrap:balance]">
          Een warme, deelbare plek om samen te herinneren en steun te vinden.
        </p>

        <div className="mt-6 rounded-2xl border border-stone-200 bg-white/70 p-5 text-left">
          <p className="text-[14px] leading-relaxed text-stone-600">
            Voor een geliefd huisdier, een dierbare die je verloor, of iemand of
            iets dat je mist. Een plek voor momenten waarop woorden tekortschieten.
          </p>
          <ol className="mt-4 space-y-2 text-[14px] text-stone-600">
            <li>
              <span className="font-medium text-stone-700">1.</span> Maak de plek
              met een foto en een paar woorden.
            </li>
            <li>
              <span className="font-medium text-stone-700">2.</span> Deel de link
              met familie en vrienden.
            </li>
            <li>
              <span className="font-medium text-stone-700">3.</span> Samen plaatsen
              jullie herinneringen en lieve woorden.
            </li>
          </ol>
          <p className="mt-4 border-t border-stone-100 pt-4 text-[13px] leading-relaxed text-stone-500">
            Aanmaken en delen is gratis. Wil je de plek daarna online houden, dan is
            dat <span className="font-medium text-stone-600">12 euro voor een jaar</span>.
            Daarna kun je verlengen, of je plek downloaden en verwijderen.
          </p>
        </div>

        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => {
              setFase("intro");
              if (typeof window !== "undefined") window.scrollTo({ top: 0 });
            }}
            className="text-[14px] font-medium text-[#6aa9d6] hover:underline"
          >
            ← Bekijk eerst het voorbeeld van Storm
          </button>
        </div>

        <div className="mt-8 space-y-5">
          {/* Foto */}
          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={() => fotoInput.current?.click()}
              className="relative h-32 w-32 overflow-hidden rounded-full border-[4px] border-white bg-stone-100 shadow-md"
            >
              {fotoPreview ? (
                <img src={fotoPreview} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-[13px] text-stone-400">
                  Foto kiezen
                </span>
              )}
            </button>
            <input
              ref={fotoInput}
              type="file"
              accept="image/*"
              onChange={kiesFoto}
              className="hidden"
            />
            <span className="mt-2 text-[12px] text-stone-400">Tik om een foto te kiezen</span>
          </div>

          {/* Type */}
          <div className="flex rounded-xl bg-white p-1 ring-1 ring-stone-200">
            {(["huisdier", "mens"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`flex-1 rounded-lg py-2 text-sm font-medium transition ${
                  type === t ? "bg-[#6aa9d6] text-white" : "text-stone-500"
                }`}
              >
                {t === "huisdier" ? "Huisdier" : "Dierbare"}
              </button>
            ))}
          </div>

          <Veld label="Naam">
            <input
              value={naam}
              onChange={(e) => setNaam(e.target.value)}
              placeholder="Bijv. Loeka"
              maxLength={60}
              className={invoer}
            />
          </Veld>

          {/* Link met live check */}
          <Veld label="De link naar deze plek">
            <div className="flex items-center rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm">
              <span className="text-stone-400">{BASIS_URL}</span>
              <input
                value={slug}
                onChange={(e) => {
                  setSlugBewerkt(true);
                  setSlug(e.target.value);
                }}
                placeholder="loeka"
                maxLength={40}
                className="ml-0.5 flex-1 bg-transparent text-stone-800 outline-none"
              />
            </div>
            {slug.trim() && slugCheck && (
              <div className="mt-1.5 text-[13px]">
                {slugCheck.beschikbaar ? (
                  <span className="text-green-600">
                    ✓ {BASIS_URL}
                    {slugWeergave} is vrij
                  </span>
                ) : (
                  <div className="text-stone-500">
                    <span className="text-rose-500">Deze link is al in gebruik.</span>
                    {slugCheck.suggesties.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {slugCheck.suggesties.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => {
                              setSlugBewerkt(true);
                              setSlug(s);
                            }}
                            className="rounded-full bg-white px-2.5 py-1 text-[12px] text-[#6aa9d6] ring-1 ring-stone-200 hover:bg-stone-50"
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </Veld>

          {/* Datums (op klein scherm onder elkaar zodat een hele datum niet afbreekt) */}
          <div className="flex flex-col gap-3 sm:flex-row">
            <Veld label="Van" klein>
              <input
                value={vanaf}
                onChange={(e) => setVanaf(e.target.value)}
                placeholder="2015"
                maxLength={20}
                className={invoer}
              />
            </Veld>
            <Veld label="Tot" klein>
              <input
                value={tot}
                onChange={(e) => setTot(e.target.value)}
                placeholder="2024"
                maxLength={20}
                className={invoer}
              />
            </Veld>
          </div>

          <Veld label="Herinnering">
            <textarea
              value={herinnering}
              onChange={(e) => setHerinnering(e.target.value)}
              placeholder="Een paar zinnen die je altijd wilt bewaren…"
              rows={4}
              maxLength={600}
              className={`${invoer} resize-none`}
            />
          </Veld>

          {/* Zichtbaarheid */}
          <Veld label="Wie mag de plek zien?">
            <div className="space-y-2">
              <Keuze
                actief={zichtbaarheid === "link"}
                onClick={() => setZichtbaarheid("link")}
                titel="Alleen met de link"
                uitleg="Niet te vinden in Google. Jij bepaalt met wie je 'm deelt."
              />
              <Keuze
                actief={zichtbaarheid === "openbaar"}
                onClick={() => setZichtbaarheid("openbaar")}
                titel="Openbaar"
                uitleg="Mag ook via Google gevonden worden."
              />
            </div>
          </Veld>

          <Veld label="Je e-mail">
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jij@voorbeeld.nl"
              type="email"
              className={invoer}
            />
            <span className="mt-1 block text-[12px] text-stone-400">
              We sturen je de link naar je plek en een seintje bij nieuwe
              herinneringen.
            </span>
          </Veld>

          {fout && (
            <p className="rounded-lg bg-rose-50 px-4 py-2 text-center text-sm text-rose-600">
              {fout}
            </p>
          )}

          <button
            type="button"
            onClick={verstuur}
            disabled={bezig}
            className="w-full rounded-xl bg-[#6aa9d6] px-4 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#5a97c4] disabled:opacity-50"
          >
            {bezig ? "Bezig met maken…" : "Maak de Troostplek"}
          </button>
        </div>
      </div>
    </main>
  );
}

// Intro: eerst het volledige voorbeeld (Storm) tonen, met een altijd bereikbare
// knop naar het maak-formulier. Zo zien mensen eerst hoe het eruitziet en worden
// ze niet weggestuurd van het idee.
function Intro({ onStart }: { onStart: () => void }) {
  return (
    <>
      <div className="bg-gradient-to-b from-[#faf7f2] to-[#f3f1ec] px-5 pt-10 pb-6">
        <div className="mx-auto max-w-[560px] text-center">
          <p className="text-[12px] font-semibold uppercase tracking-[0.15em] text-[#6aa9d6]">
            Voorbeeld
          </p>
          <h1 style={serif} className="mt-1 text-[30px] text-stone-800">
            Zo ziet een Troostplek eruit
          </h1>
          <p className="mx-auto mt-2 max-w-[420px] text-[15px] leading-relaxed text-stone-500 [text-wrap:balance]">
            Dit is de plek van Storm. Scroll er rustig doorheen, en maak dan je
            eigen Troostplek voor wie jij mist.
          </p>
          <button
            type="button"
            onClick={onStart}
            className="mt-5 inline-block rounded-xl bg-[#6aa9d6] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#5a97c4]"
          >
            Maak je eigen Troostplek
          </button>
          <p className="mt-3 text-[13px] text-stone-500">
            Aanmaken en delen is gratis. Online houden is{" "}
            <span className="font-medium text-stone-600">12 euro voor een jaar</span>.
          </p>
        </div>
      </div>

      <GedenkplekView data={demoStorm} />

      {/* Meescrollende knop: altijd bereikbaar terwijl je Storm bekijkt. */}
      <div className="sticky bottom-0 z-20 border-t border-stone-200 bg-white/90 px-5 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-[560px] items-center justify-between gap-3">
          <span className="text-[13px] text-stone-500">Zelf er een maken?</span>
          <button
            type="button"
            onClick={onStart}
            className="rounded-xl bg-[#6aa9d6] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#5a97c4]"
          >
            Maak je eigen Troostplek
          </button>
        </div>
      </div>
    </>
  );
}

const invoer =
  "w-full rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm text-stone-800 placeholder:text-stone-400 focus:border-[#6aa9d6] focus:outline-none focus:ring-2 focus:ring-[#dceaf6]";

function Veld({
  label,
  children,
  klein,
}: {
  label: string;
  children: React.ReactNode;
  klein?: boolean;
}) {
  return (
    <label className={`block ${klein ? "flex-1" : ""}`}>
      <span className="mb-1 block text-[13px] font-medium text-stone-600">{label}</span>
      {children}
    </label>
  );
}

function Keuze({
  actief,
  onClick,
  titel,
  uitleg,
}: {
  actief: boolean;
  onClick: () => void;
  titel: string;
  uitleg: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-xl border px-4 py-3 text-left transition ${
        actief ? "border-[#6aa9d6] bg-[#f2f8fc]" : "border-stone-200 bg-white"
      }`}
    >
      <span className="block text-sm font-medium text-stone-700">{titel}</span>
      <span className="mt-0.5 block text-[12px] text-stone-500">{uitleg}</span>
    </button>
  );
}

function KlaarScherm({ slug, beheertoken }: { slug: string; beheertoken: string }) {
  const [gekopieerd, setGekopieerd] = useState<"plek" | "beheer" | null>(null);
  const plekUrl = useMemo(() => `https://www.talktobenji.com/${slug}`, [slug]);
  const beheerUrl = useMemo(
    () => `https://www.talktobenji.com/${slug}?sleutel=${beheertoken}`,
    [slug, beheertoken]
  );

  async function kopieer(wat: "plek" | "beheer", tekst: string) {
    try {
      await navigator.clipboard.writeText(tekst);
      setGekopieerd(wat);
      setTimeout(() => setGekopieerd(null), 2000);
    } catch {
      /* niets */
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-[#faf7f2] to-[#eef1f5] px-5 py-12">
      <div className="mx-auto max-w-[460px] text-center">
        <h1 style={serif} className="text-[30px] text-stone-800">
          De plek staat klaar
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-stone-500">
          Deel de eerste link met familie en vrienden. Op dit apparaat kun je de plek
          gewoon via die link beheren: nieuwe herinneringen keur je op de pagina zelf
          goed, alleen jij ziet die.
        </p>

        <a
          href={`/${slug}`}
          className="mt-6 inline-block w-full rounded-xl bg-[#6aa9d6] px-4 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-[#5a97c4]"
        >
          Bekijk en beheer de Troostplek
        </a>

        <div className="mt-8 space-y-4 text-left">
          <LinkBlok
            titel="Link om te delen"
            waarde={plekUrl}
            gekopieerd={gekopieerd === "plek"}
            onKopieer={() => kopieer("plek", plekUrl)}
          />
          <LinkBlok
            titel="Reservelink om zelf te beheren op een ander apparaat (bewaar deze)"
            waarde={beheerUrl}
            gekopieerd={gekopieerd === "beheer"}
            onKopieer={() => kopieer("beheer", beheerUrl)}
            geheim
          />
        </div>

        {/* Tip: plek op het beginscherm zetten → opent volledig scherm als een app */}
        <div className="mt-6 rounded-xl border border-stone-200 bg-white p-4 text-left">
          <span className="block text-[13px] font-medium text-stone-600">
            Tip: zet de plek op je beginscherm
          </span>
          <p className="mt-1.5 text-[13px] leading-relaxed text-stone-500">
            Dan opent de Troostplek als een eigen app, helemaal schermvullend zonder
            balken eromheen. Open de plek op je telefoon, tik op de deelknop en kies
            {" "}
            <span className="font-medium text-stone-600">
              &ldquo;Zet op beginscherm&rdquo;
            </span>
            . Op de iPhone gaat dit via Safari.
          </p>
        </div>
      </div>
    </main>
  );
}

function LinkBlok({
  titel,
  waarde,
  gekopieerd,
  onKopieer,
  geheim,
}: {
  titel: string;
  waarde: string;
  gekopieerd: boolean;
  onKopieer: () => void;
  geheim?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-4 ${
        geheim ? "border-amber-200 bg-amber-50" : "border-stone-200 bg-white"
      }`}
    >
      <span className="block text-[13px] font-medium text-stone-600">{titel}</span>
      <div className="mt-2 flex items-center gap-2">
        <input
          readOnly
          value={waarde}
          className="flex-1 truncate rounded-lg border border-stone-200 bg-white px-3 py-2 text-[12px] text-stone-600"
        />
        <button
          type="button"
          onClick={onKopieer}
          className="shrink-0 rounded-lg bg-stone-700 px-3 py-2 text-[12px] font-medium text-white hover:bg-stone-800"
        >
          {gekopieerd ? "Gekopieerd" : "Kopieer"}
        </button>
      </div>
    </div>
  );
}
