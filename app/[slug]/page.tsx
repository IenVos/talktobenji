import type { Metadata, Viewport } from "next";
import { fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import { notFound } from "next/navigation";
import { GedenkplekLive } from "@/components/gedenkplek/GedenkplekLive";

// Altijd vers controleren of de plek bestaat; de weergave zelf is reactief (client).
export const dynamic = "force-dynamic";

// Browserbalk in de kleur van de lucht, zodat de bovenkant op de telefoon
// met de pagina versmelt (zo min mogelijk "chrome" boven de plek).
export const viewport: Viewport = {
  themeColor: "#32507d",
};

type Props = {
  params: { slug: string };
  searchParams: { sleutel?: string };
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const plek = await fetchQuery(api.gedenkplekken.getBySlug, {
    slug: params.slug,
  }).catch(() => null);
  // Echte 404 (geen soft-404): notFound() vóór het streamen aanroepen.
  if (!plek) notFound();

  // Nog niet online (deel-slot: nog niet betaald): geen naam/herinnering lekken
  // in de preview, en niet indexeren. De pagina zelf toont een "nog niet online"-
  // scherm (voor de maker de beheer-stand).
  if (plek.online === false) {
    return {
      title: "Troostplek",
      robots: { index: false, follow: false },
    };
  }

  const openbaar = plek.zichtbaarheid === "openbaar";
  return {
    title: `${plek.naam} — Troostplek`,
    description: plek.herinnering?.slice(0, 160) || undefined,
    // Openbaar: overal indexeerbaar. "Alleen met de link": NIET in Google
    // (googlebot noindex houdt de belofte "niet te vinden in Google" overeind),
    // maar de generieke robots blijft indexeerbaar zodat WhatsApp/Facebook wél
    // een deel-preview maken (die slaan 'm over bij een algemene noindex).
    robots: openbaar
      ? { index: true, follow: true }
      : { index: true, follow: true, googleBot: { index: false, follow: false } },
    alternates: { canonical: `https://www.talktobenji.com/${plek.slug}` },
    // "Zet op beginscherm" opent de plek volledig scherm (zonder browserbalken),
    // op iPhone via apple-mobile-web-app-capable; de statusbalk-laag is transparant
    // zodat de lucht helemaal tot bovenaan doorloopt. (Een gewone gedeelde link
    // houdt altijd de browserbalken; dat bepaalt de telefoon, niet de site.)
    appleWebApp: {
      capable: true,
      statusBarStyle: "black-translucent",
      title: plek.naam,
    },
    other: { "mobile-web-app-capable": "yes" },
    openGraph: {
      title: `${plek.naam} — Troostplek`,
      url: `https://www.talktobenji.com/${plek.slug}`,
      siteName: "Talk To Benji",
      // og:image komt uit app/[slug]/opengraph-image.tsx: de lucht met de foto.
      type: "profile",
    },
    // Twitter-tags expliciet overschrijven: anders erft de plek het Benji-logo
    // uit de root-layout. Nu grote kaart met de plek-foto zelf.
    twitter: {
      card: "summary_large_image",
      title: `${plek.naam} — Troostplek`,
      description: plek.herinnering?.slice(0, 160) || undefined,
      images: [`https://www.talktobenji.com/${plek.slug}/opengraph-image`],
    },
  };
}

export default async function PlekPage({ params, searchParams }: Props) {
  const plek = await fetchQuery(api.gedenkplekken.getBySlug, {
    slug: params.slug,
  }).catch(() => null);
  if (!plek) notFound();
  return <GedenkplekLive slug={params.slug} sleutel={searchParams?.sleutel} />;
}
