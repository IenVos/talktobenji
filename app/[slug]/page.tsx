import type { Metadata } from "next";
import { fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import { notFound } from "next/navigation";
import { GedenkplekLive } from "@/components/gedenkplek/GedenkplekLive";

// Altijd vers controleren of de plek bestaat; de weergave zelf is reactief (client).
export const dynamic = "force-dynamic";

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

  const indexeren = plek.zichtbaarheid === "openbaar";
  return {
    title: `${plek.naam} — gedenkplek`,
    description: plek.herinnering?.slice(0, 160) || undefined,
    robots: { index: indexeren, follow: indexeren },
    alternates: { canonical: `https://www.talktobenji.com/${plek.slug}` },
    openGraph: {
      title: `${plek.naam} — gedenkplek`,
      url: `https://www.talktobenji.com/${plek.slug}`,
      siteName: "Talk To Benji",
      images: plek.fotoUrl ? [{ url: plek.fotoUrl }] : undefined,
      type: "profile",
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
