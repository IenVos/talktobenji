import { fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import type { Metadata } from "next";
import { LandingPageView } from "@/components/LandingPageView";
import BlokPaginaView from "@/components/BlokPaginaView";

// Altijd vers uit Convex lezen, zodat admin-wijzigingen direct zichtbaar zijn
// (anders cachet Next.js de gerenderde pagina en zie je edits pas na een deploy).
export const dynamic = "force-dynamic";

type Props = { params: { slug: string } };

// Keuze-/doorstuurpagina's: routeren bezoekers door de funnel naar de juiste
// verliestype-LP, zelf geen zoekinstap. Uit de index (wel follow, zodat ze hun
// linkwaarde doorgeven aan de pagina's waar ze naartoe wijzen).
const NOINDEX_LP_SLUGS = new Set(["niet-alleen-kiezen", "zij-aan-zij-verliestype"]);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const forceNoindex = NOINDEX_LP_SLUGS.has(params.slug);
  // Nieuw blok-systeem heeft voorrang.
  const blok = await fetchQuery(api.blokPaginas.getBySlug, { slug: params.slug }).catch(() => null);
  if (blok) {
    return {
      title: blok.pageTitle,
      description: blok.metaDescription || undefined,
      robots: { index: !forceNoindex, follow: true },
      alternates: { canonical: `https://www.talktobenji.com/lp/${blok.slug}` },
    };
  }
  const page = await fetchQuery(api.landingPages.getBySlug, { slug: params.slug }).catch(() => null);
  if (!page) return { robots: { index: false, follow: false } };
  return {
    title: page.pageTitle,
    description: (page as any).metaDescription || undefined,
    robots: { index: !forceNoindex && !(page as any).noindex, follow: true },
    alternates: { canonical: `https://www.talktobenji.com/lp/${page.slug}` },
  };
}

export default async function LandingPage({ params }: Props) {
  // Nieuw blok-systeem heeft voorrang; valt anders terug op de oude LP.
  const blok = await fetchQuery(api.blokPaginas.getBySlug, { slug: params.slug }).catch(() => null);
  if (blok) {
    // Zorg voor precies één H1: een hero-blok rendert die zelf (titel1). Heeft de
    // pagina geen hero, dan een visueel verborgen H1 (SEO) uit de eerste bloktitel.
    const blocks = (blok.blocks ?? []) as any[];
    const heeftHeroH1 = blocks.some((b) => b.type === "hero" && b.titel1);
    const h1Tekst = heeftHeroH1 ? null : (blocks.find((b) => b.titel)?.titel ?? blok.pageTitle);
    return (
      <>
        {h1Tekst && <h1 className="sr-only">{h1Tekst}</h1>}
        <BlokPaginaView
          blocks={blok.blocks}
          slug={blok.slug}
          accentKleur={blok.accentKleur}
          ehPopup={{
            aan: (blok as any).ehPopupAan,
            modus: (blok as any).ehPopupModus,
            tekst: (blok as any).ehPopupTekst,
            knopTekst: (blok as any).ehPopupKnopTekst,
            knopUrl: (blok as any).ehPopupKnopUrl,
            knopKleur: (blok as any).ehPopupKnopKleur,
          }}
        />
      </>
    );
  }

  const page = await fetchQuery(api.landingPages.getBySlug, { slug: params.slug }).catch(() => null);
  return (
    <>
      {page?.heroTitle && <h1 className="sr-only">{page.heroTitle}</h1>}
      <LandingPageView slug={params.slug} />
    </>
  );
}
