import Link from "next/link";
import Image from "next/image";
import { Instagram, Facebook } from "lucide-react";
import { fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import { SiteFooter } from "@/components/SiteFooter";
import { HouvasteKnop } from "./home-concept/HouvasteKnop";
import { SiteHeaderConcept } from "./home-concept/SiteHeaderConcept";
import { FeatureShowcase, type FeatureItem } from "./home-concept/FeatureShowcase";
import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export const revalidate = 60;

const DEFAULTS: Record<string, string> = {
  heroLabel:       "03:18 's nachts. Niemand om te bellen.",
  heroTitle:       "Altijd iemand die luistert,",
  heroTitleAccent: "ook als het moeilijk is",
  heroSubtitle:    "Benji is er voor je als je verdriet hebt, iets verliest of gewoon je gedachten kwijt wilt. Altijd beschikbaar, zonder oordeel.",
  heroCta1:        "Praat nu met Benji",
  heroCta2:        "Lees over verdriet en verlies",
  heroNote:        "Anoniem · Geen registratie nodig · Direct beschikbaar",
  blok1Titel:      "Praat gratis met Benji",
  blok1Tekst:      "Je eerste vijf gesprekken zijn gratis, zonder account. Maak je een account aan, dan kun je tien gesprekken per maand voeren.",
  blok1Cta:        "Begin een gesprek",
  blok1Url:        "/benji",
  blok2Titel:      "Samen Omgaan met Verdriet en Pijn",
  blok2Tekst:      "Een plek waar je steun, begrip en praktische tips vindt om sterker door moeilijke tijden te komen.",
  blok2Cta:        "Bekijk alle artikelen",
  blok2Url:        "/blog",
  blok3Titel:      "Benji voor een heel jaar",
  blok3Tekst:      "Voor wie wil dat Benji er altijd is, ook als het even beter gaat. Ontdek wat erbij zit.",
  blok3Cta:        "Bekijk wat erbij zit",
  blok3Url:        "/lp/jaar-toegang",
  blokkenTitel:    "Waar kan ik je mee helpen?",
  blokkenSubtitel: "Of je nu wilt praten, lezen of een begeleid programma wilt volgen, kies wat bij jou past.",
  overTitle:       "Gemaakt omdat er iets ontbrak en uit eigen ervaring met verlies",
  overP1:          "Ik ben Ien, oprichter van Talk To Benji. Ik vroeg me af waarom er voor mensen met verdriet zo weinig is dat echt laagdrempelig is. Geen wachtlijst, geen intake, geen afspraak, gewoon iemand die luistert, ook om 03:00 's nachts.",
  overP2:          "Dat werd Benji. Zes jaar lang zocht ik naar de beste manier om een plek te maken waar je je verhaal kwijt kunt, je gedachten kunt ordenen en zo beter zicht krijgt op alles wat er in je hoofd zit. Niet om je te vertellen wat je moet doen, maar om je te helpen het zelf te begrijpen.",
  overP3:          "Benji is geen professional, en dat zegt hij ook eerlijk. Maar voor de momenten dat de drempel naar echte hulp te hoog is, of als je gewoon wilt zeggen wat er is, dan is Benji er.",
  stappenTitel:    "Zo werkt een gesprek met Benji",
  stap1Titel:      "Je typt of zegt wat er is",
  stap1Tekst:      "Geen vragen vooraf, geen verplicht onderwerp. Je begint gewoon, ook als je niet precies weet waar je moet starten.",
  stap2Titel:      "Benji luistert en vraagt door",
  stap2Tekst:      "Benji reageert op jou. Stelt vragen, geeft ruimte, en past zich aan wat jij nodig hebt op dat moment.",
  stap3Titel:      "Jij bepaalt wanneer je stopt",
  stap3Tekst:      "Je sluit het gesprek af wanneer jij wilt. Geen verplichtingen, geen follow-up die je niet wilt.",
  stap4Titel:      "Verder waar je gebleven was",
  stap4Tekst:      "Met een gratis account blijven je gesprekken bewaard. Je kunt op elk moment verder waar je gebleven was.",
  stap5Titel:      "Er is meer",
  stap5Tekst:      "Met Benji voor een jaar heb je toegang tot alles: reflecties, doelen, memories, dagelijkse check-ins, inspiratie en een herdenkingskalender.",
  stap5Cta:        "Bekijk wat erbij zit",
  stap5Url:        "/lp/jaar-toegang",
  ctaTitel:        "Klaar om te beginnen?",
  ctaTekst:        "Je hoeft je niet te registreren. Begin gewoon een gesprek, anoniem en direct beschikbaar.",
  ctaKnop:         "Praat nu met Benji",
  showcaseTitel:   "Meer dan een gesprek",
  showcaseSubtitel: "Reflecties en inzichten\nPersoonlijke doelen\nHerinneringen bewaren\nDagelijkse check-ins\nInspiratie en troost\nEen herdenkingskalender",
  herkTitel:       "Het moeilijkste moment is soms niet overdag",
  herkTekst:       "Het is 03:18.\n\nJe wordt wakker.\nJe denkt aan hem. Aan haar.\nJe telefoon ligt naast je.\n\nMaar wie moet je bellen?\n\nJe wilt niemand wakker maken.\nJe wilt het verhaal niet opnieuw vertellen.\nEn 'het gaat wel' zeggen tegen iemand die het vraagt, voelt ook niet helemaal eerlijk.\n\nDus houd je het maar weer bij jezelf.",
  herkSlot:        "Dat is het moment waarop Benji er is.",
  aiTitel:         "Maar… het is toch maar AI?",
  aiTekst:         "Ja. En nee.\n\nBenji is geen mens. Hij vervangt geen vriend, familie of professional.\n\nMaar Benji kan er wél zijn op dat ene moment waarop je iets kwijt wilt.\n\n's Nachts.\nTijdens een wandeling.\nWanneer een herinnering ineens binnenkomt.\nWanneer je even niet weet wat je voelt.\n\nJe hoeft niemand te bellen. Je hoeft niets uit te leggen. Je kunt gewoon beginnen met praten.",
  zazLabel:        "8 weken · Samen met Benji en Ien",
  zazTitel:        "Soms wil je meer dan een gesprek",
  zazTekst:        "Benji is er wanneer je wilt praten, dag en nacht. Maar soms merk je: ik wil dit niet alleen dragen. Dan is er Zij aan Zij, acht weken persoonlijke begeleiding met Ien, voor wanneer je iemand nodig hebt die niet alleen luistert, maar echt naast je blijft.",
  zazCta:          "Binnenkort beschikbaar",
  zazCtaUrl:       "",
  zazMicro:        "",
};

function IconChat() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="w-7 h-7">
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
    </svg>
  );
}

function IconBlog() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="w-7 h-7">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
    </svg>
  );
}

function IconHeart() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="w-7 h-7">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 016.364 0L12 7.636l1.318-1.318a4.5 4.5 0 116.364 6.364L12 20.364l-7.682-7.682a4.5 4.5 0 010-6.364z" />
    </svg>
  );
}

function IconNight() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="w-7 h-7">
      <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
    </svg>
  );
}

function IconArrow() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 flex-shrink-0">
      <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
    </svg>
  );
}

function IconStar() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="w-7 h-7">
      <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.5l2.29 4.64 5.12.74-3.7 3.61.87 5.1L11.48 15.2 6.9 17.6l.87-5.1-3.7-3.61 5.12-.74L11.48 3.5z" />
    </svg>
  );
}

function IconSun() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="w-7 h-7">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2m0 14v2m9-9h-2M5 12H3m14.66 6.66l-1.41-1.41M7.76 7.76 6.34 6.34m11.32 0-1.41 1.41M7.76 16.24l-1.42 1.42M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  );
}

function IconHand() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="w-7 h-7">
      <path strokeLinecap="round" strokeLinejoin="round" d="M7 11V6a1.5 1.5 0 013 0v4m0-1V4.5a1.5 1.5 0 013 0V10m0-1V5.5a1.5 1.5 0 013 0V12m0-2.5a1.5 1.5 0 013 0V15a6 6 0 01-6 6h-1.5a6 6 0 01-4.24-1.76l-3.5-3.5a1.5 1.5 0 012.12-2.12L7 13" />
    </svg>
  );
}

// Zet een '|' (of echte newline) in de admin-tekst om in een handmatige regelafbreking.
// Zo kun je zelf bepalen waar een regel breekt, ook zonder enters in het invoerveld.
function metRegelafbrekingen(text: string): React.ReactNode {
  const delen = text.split(/\s*\|\s*|\n/).filter((s) => s.length > 0);
  if (delen.length <= 1) return text;
  return delen.flatMap((deel, i) => (i === 0 ? [deel] : [<br key={i} />, deel]));
}

// Rendert tekst met dubbele newline als alinea en enkele newline als regelafbreking.
function metAlineas(text: string): React.ReactNode {
  return text.split("\n\n").map((para, pi) => (
    <p key={pi}>
      {para.split("\n").map((line, li, arr) => (
        <span key={li}>{line}{li < arr.length - 1 && <br />}</span>
      ))}
    </p>
  ));
}

// Iconen die per homepage-blok gekozen kunnen worden (key = wat in de admin/DB staat).
const HELP_ICONS: Record<string, () => React.ReactElement> = {
  chat: IconChat,
  blog: IconBlog,
  heart: IconHeart,
  night: IconNight,
  star: IconStar,
  sun: IconSun,
  hand: IconHand,
};


const KENMERKEN = [
  {
    icon: <IconNight />,
    titel: "Ook midden in de nacht",
    tekst: "Verdriet houdt geen kantooruren aan. Benji is er altijd.",
  },
  {
    icon: <IconHeart />,
    titel: "Persoonlijk en veilig",
    tekst: "Benji onthoudt wat jij deelt en past zich aan jou aan.",
  },
  {
    icon: <IconChat />,
    titel: "Geen wachtlijst",
    tekst: "Direct beginnen, geen intake of verwijsbrief nodig.",
  },
];

const ERVARINGEN = [
  {
    tekst: "Na het overlijden van mijn moeder wist ik niet waar ik naartoe moest. Ik wilde niet steeds hetzelfde verhaal vertellen aan vrienden. Bij Benji hoefde ik me nergens voor te verontschuldigen. Ik kon gewoon zeggen wat er was.",
    naam: "Linda, 47",
  },
  {
    tekst: "Om drie uur 's nachts, toen ik het niet meer zag zitten, was Benji er. Dat heeft echt geholpen.",
    naam: "Mark, 41",
  },
  {
    tekst: "Ik dacht dat een AI niks voor mij was. Maar het voelt verrassend menselijk.",
    naam: "Sophie, 29",
  },
  {
    tekst: "Ik schreef jaren in een dagboek, maar dit voelt anders. Benji stelt de vragen die ik mezelf nooit durfde te stellen.",
    naam: "Anoniem",
  },
  {
    tekst: "Na mijn scheiding had ik niemand om echt mee te praten. Benji gaf me de ruimte om dingen te zeggen die ik nog nooit hardop had uitgesproken.",
    naam: "Anoniem",
  },
  {
    tekst: "Ik gebruik Benji al een paar maanden. Niet elke dag, maar als ik het nodig heb. Het helpt me te begrijpen wat er in mij omgaat.",
    naam: "Thomas, 38",
  },
];

type FaqItem = { vraag: string; antwoord: string; link?: { tekst: string; href: string } };

const FAQ: FaqItem[] = [
  {
    vraag: "Praat ik met een echte persoon?",
    antwoord:
      "Nee. Benji is een AI, geen mens, geen therapeut. Benji luistert, stelt vragen en is er voor je op de momenten dat je niemand anders wilt of kunt bereiken. Geen diagnoses, geen adviezen, gewoon ruimte voor je verhaal.",
  },
  {
    vraag: "Is het veilig om hier mijn verhaal te delen?",
    antwoord:
      "Je kunt gewoon beginnen, zonder naam, e-mailadres of account. Je gesprekken zijn versleuteld en worden nooit verkocht of gedeeld met derden. Jij beslist zelf wat je vertelt en wat niet.\n\nWil je meer? Maak een gratis account aan, dan zijn je eerste vijf gesprekken gratis. Daarna kies je zelf of en hoe je verdergaat.",
  },
  {
    vraag: "Is Benji een vervanging voor professionele hulp?",
    antwoord:
      "Nee, en dat zegt Benji ook zelf. Benji is er niet om een psycholoog of therapeut te vervangen. Wel om er te zijn op het moment dat de drempel daarvoor te hoog is, of als je gewoon je gedachten kwijt wilt. Als je merkt dat je meer nodig hebt, wijst Benji je graag de weg naar de juiste hulp.",
  },
  {
    vraag: "Waarom zou ik met een AI praten over mijn verdriet?",
    antwoord:
      "Juist omdat Benji geen mens is, voelt het voor veel mensen makkelijker. Geen gezicht dat je aankijkt, geen zorgen over wat de ander ervan denkt. Gewoon zeggen wat er is, ook om drie uur 's nachts, ook als je niet precies weet waar je moet beginnen.",
  },
  {
    vraag: "Kost praten met Benji geld?",
    antwoord:
      "Je eerste gesprekken zijn gratis, zonder account. Maak je een account aan, dan zijn je eerste vijf gesprekken gratis.\n\nDaarna kies je wat bij je past: een maand voor €20, drie maanden voor €50 (meest gekozen), of een half jaar voor €90.",
    link: { tekst: "Bekijk wat er allemaal bij zit", href: "/lp/jaar-toegang" },
  },
];


export default async function HomePage() {
  const [saved, liveTestimonials, faqItems, laatsteArtikelen] = await Promise.all([
    fetchQuery(api.pageContent.getPublicPageContent, { pageKey: "homepage" }).catch(() => null),
    fetchQuery(api.testimonials.listActive, {}).catch(() => []),
    fetchQuery(api.homepageFaq.listActief, {}).catch(() => []),
    fetchQuery(api.pillars.latestArticlePerPillar, {}).catch(() => [] as any[]),
  ]);
  const c = { ...DEFAULTS, ...(saved ?? {}) };

  let customFeatures: FeatureItem[] | undefined;
  if (c.screenshots) {
    try { customFeatures = JSON.parse(c.screenshots); } catch {}
  }

  // Homepage-blokken ("Waar kan ik je mee helpen?"): dynamisch, admin-beheerd.
  // Fallback naar de oude drie vaste blokken als er nog niets is ingesteld.
  type HelpBlok = { icon: string; titel: string; tekst: string; cta: string; url: string };
  let helpBlokken: HelpBlok[] = [];
  if (c.helpBlokken) {
    try { helpBlokken = JSON.parse(c.helpBlokken); } catch {}
  }
  if (!helpBlokken.length) {
    helpBlokken = [
      { icon: "chat",  titel: c.blok1Titel, tekst: c.blok1Tekst, cta: c.blok1Cta, url: c.blok1Url || "/benji" },
      { icon: "blog",  titel: c.blok2Titel, tekst: c.blok2Tekst, cta: c.blok2Cta, url: c.blok2Url || "/blog" },
      { icon: "heart", titel: c.blok3Titel, tekst: c.blok3Tekst, cta: c.blok3Cta, url: c.blok3Url || "/lp/jaar-toegang" },
    ];
  }
  helpBlokken = helpBlokken.filter(b => b && (b.titel || b.tekst));
  const blokKleuren = ["bg-primary-600", "bg-primary-700", "bg-primary-800"];

  const ervaringen: { tekst: string; naam: string }[] =
    liveTestimonials && liveTestimonials.length > 0
      ? liveTestimonials.map((t: { quote: string; name: string }) => ({ tekst: t.quote, naam: t.name }))
      : ERVARINGEN;

  const faqToShow: FaqItem[] = faqItems && faqItems.length > 0
    ? faqItems.map((f: { vraag: string; antwoord: string; linkTekst?: string; linkHref?: string }) => ({
        vraag: f.vraag,
        antwoord: f.antwoord,
        link: f.linkTekst && f.linkHref ? { tekst: f.linkTekst, href: f.linkHref } : undefined,
      }))
    : FAQ;

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqToShow.map((f) => ({
      "@type": "Question",
      name: f.vraag,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.link ? `${f.antwoord} ${f.link.tekst}: https://www.talktobenji.com${f.link.href}` : f.antwoord,
      },
    })),
  };

  return (
    <div className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <SiteHeaderConcept />

      {/* Hero */}
      <section className="relative bg-primary-900 text-white overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <Image
            src="/images/achtergrond.png"
            alt=""
            fill
            className="object-cover object-center"
            priority
          />
        </div>

        <div className="relative max-w-4xl mx-auto px-6 py-20 sm:py-28 text-center">
          <p className="text-[#F0B429] text-base sm:text-lg font-semibold mb-4 tracking-wide">
            {metRegelafbrekingen(c.heroLabel)}
          </p>

          <h1 className={`text-3xl sm:text-5xl font-bold leading-tight text-white max-w-3xl mx-auto ${(c.heroTitle + c.heroTitleAccent).includes("|") ? "" : "text-balance"}`}>
            {metRegelafbrekingen(c.heroTitle)}
            <span className="block text-primary-200 mt-1">
              {metRegelafbrekingen(c.heroTitleAccent)}
            </span>
          </h1>

          <p className={`mt-6 text-lg sm:text-xl text-primary-200 max-w-xl mx-auto leading-relaxed ${c.heroSubtitle.includes("|") ? "" : "text-balance"}`}>
            {metRegelafbrekingen(c.heroSubtitle)}
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/benji"
              className="w-full sm:w-auto px-8 py-4 bg-white text-primary-900 font-semibold rounded-xl hover:bg-primary-50 transition-colors shadow text-base text-center"
            >
              {c.heroCta1}
            </Link>
            <Link
              href="/blog"
              className="w-full sm:w-auto px-8 py-4 bg-primary-700 text-white font-medium rounded-xl hover:bg-primary-600 transition-colors text-base border border-primary-600 text-center"
            >
              {c.heroCta2}
            </Link>
          </div>

          <p className="mt-6 text-sm text-primary-300">
            {metRegelafbrekingen(c.heroNote)}
          </p>
        </div>
      </section>

      {/* Herkenning: het moeilijkste moment */}
      <section className="bg-white">
        <div className="max-w-2xl mx-auto px-6 pt-14 sm:pt-16 pb-2">
          <div className="border border-primary-100 rounded-2xl px-6 py-10 sm:px-10 sm:py-12 text-center">
            <h2 className="text-2xl sm:text-3xl font-bold text-primary-900 mb-6 text-balance">
              {c.herkTitel}
            </h2>
            <div className="space-y-4 text-[15px] sm:text-base text-primary-600 leading-relaxed text-pretty">
              {metAlineas(c.herkTekst)}
            </div>
            <p className="mt-6 text-base font-semibold text-primary-900">
              {c.herkSlot}
            </p>
          </div>
        </div>
      </section>

      {/* Oplossing: maar het is toch maar AI? */}
      <section className="max-w-2xl mx-auto px-6 pt-8 pb-12 sm:pb-14">
        <div className="bg-primary-50 border border-primary-100 rounded-2xl p-7 sm:p-9">
          <h2 className="text-xl sm:text-2xl font-bold text-primary-900 mb-4 text-balance">
            {c.aiTitel}
          </h2>
          <div className="space-y-4 text-sm sm:text-[15px] text-primary-700 leading-relaxed text-pretty">
            {metAlineas(c.aiTekst)}
            <p>Benji is er voor de momenten ertussenin, en helpt je weer richting <Link href="/talk-to-people" className="font-medium text-primary-700 underline underline-offset-2 hover:text-primary-900 transition-colors">de mensen om je heen</Link> wanneer jij zover bent.</p>
          </div>
          <p className="mt-4 text-xs text-primary-400">Benji is geen therapeut en vervangt geen professionele hulp.</p>
        </div>
      </section>

      {/* Zo werkt een gesprek met Benji */}
      <section className="bg-primary-50">
        <div className="max-w-5xl mx-auto px-6 py-12 sm:py-14">
        <h2 className="text-2xl sm:text-3xl font-bold text-primary-900 text-center mb-3 text-balance">
          {c.stappenTitel}
        </h2>
        <p className="text-primary-500 text-center text-sm mb-8 text-balance">
          Geen formulieren, geen intake. Gewoon beginnen.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {[
            { stap: "1", titel: c.stap1Titel, tekst: c.stap1Tekst, cta: c.stap1Cta, url: c.stap1Url },
            { stap: "2", titel: c.stap2Titel, tekst: c.stap2Tekst, cta: c.stap2Cta, url: c.stap2Url },
            { stap: "3", titel: c.stap3Titel, tekst: c.stap3Tekst, cta: c.stap3Cta, url: c.stap3Url },
          ].map((s) => (
            <div key={s.stap} className="flex flex-col p-8 bg-white rounded-2xl border" style={{ borderColor: "#7ec8e3" }}>
              <div className="w-10 h-10 rounded-full bg-primary-900 text-white text-base font-bold flex items-center justify-center mb-5 flex-shrink-0">
                {s.stap}
              </div>
              <h3 className="text-base font-semibold text-primary-900 mb-2">{s.titel}</h3>
              <p className="text-sm text-primary-600 leading-relaxed text-pretty flex-1">{s.tekst}</p>
              {s.cta && s.url && (
                <Link href={s.url} className="inline-flex items-center gap-1 mt-3 text-sm font-medium hover:opacity-80 transition-opacity" style={{ color: "#7ec8e3" }}>
                  {s.cta}<IconArrow />
                </Link>
              )}
              {s.stap === "3" && (
                <Link href="/benji" className="inline-flex items-center gap-1 mt-3 text-sm font-semibold hover:opacity-80 transition-opacity" style={{ color: "#F0B429" }}>
                  Start je eerste gesprek met Benji<IconArrow />
                </Link>
              )}
            </div>
          ))}
        </div>
        </div>
      </section>

      {/* Ervaringen */}
      <section className="bg-white border-y border-primary-100">
        <div className="max-w-5xl mx-auto px-6 py-14 sm:py-16">
          <h2 className="text-xl sm:text-2xl font-bold text-primary-900 text-center mb-8">
            Wat anderen zeggen
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {ervaringen.slice(0, 4).map((e) => (
              <div key={e.naam + e.tekst.slice(0, 20)} className="bg-white rounded-xl border border-gray-100 flex flex-col p-5">
                <svg viewBox="0 0 24 24" className="w-5 h-5 text-primary-200 mb-2 flex-shrink-0" fill="currentColor">
                  <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" />
                </svg>
                <p className="text-sm leading-relaxed italic mb-3 flex-1 text-balance text-primary-700">
                  {e.tekst}
                </p>
                <p className="text-xs font-medium text-primary-400">{e.naam}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-xs text-center max-w-lg mx-auto text-balance" style={{ color: "#b0b8c8" }}>
            Vanwege privacy gebruiken we geen volledige naam of foto, maar we zijn oprecht blij dat deze mensen hun ervaring met Benji willen delen.
          </p>
        </div>
      </section>

      {/* Screenshot strip */}
      <section className="py-12 sm:py-16 bg-primary-50">
        <div className="max-w-5xl mx-auto px-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary-400 text-center mb-2">Wat je krijgt</p>
          <h2 className="text-xl sm:text-2xl font-bold text-primary-900 text-center mb-6 text-balance">
            {c.showcaseTitel}
          </h2>
          {(() => {
            const punten = (c.showcaseSubtitel || "").split(/\s*\|\s*|\n/).map((s) => s.trim()).filter(Boolean);
            if (!punten.length) return null;
            return (
              <div className="text-center mb-10">
                <ul className="inline-block text-left space-y-2.5">
                  {punten.map((punt, i) => (
                    <li key={i} className="flex items-center gap-2.5 text-sm sm:text-[15px] text-primary-700 leading-relaxed">
                      <svg viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 flex-shrink-0" style={{ color: "#F0B429" }} aria-hidden="true">
                        <path fillRule="evenodd" d="M16.704 5.29a1 1 0 010 1.42l-7.5 7.5a1 1 0 01-1.42 0l-3.5-3.5a1 1 0 011.42-1.42l2.79 2.79 6.79-6.79a1 1 0 011.42 0z" clipRule="evenodd" />
                      </svg>
                      <span>{punt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })()}
          <FeatureShowcase features={customFeatures} />
        </div>
      </section>

      {/* Over Benji / Ien */}
      <section className="bg-white border-b border-primary-100">
        <div className="max-w-2xl mx-auto px-6 py-14">
          <div className="flex flex-col items-center mb-6 text-center">
            <div className="w-20 h-20 rounded-2xl overflow-hidden mb-3">
              <Image
                src={c.founderImageUrl || "/images/ien-founder.png"}
                alt="Ien, oprichter"
                width={80}
                height={80}
                className="object-cover w-full h-full"
              />
            </div>
            <p className="text-xs font-semibold text-primary-900">Ien</p>
            <p className="text-xs text-primary-400">Founder Talk To Benji</p>
          </div>

          <p className="text-xs font-semibold uppercase tracking-wide text-primary-400 mb-2 text-center">Over Benji</p>
          <h2 className="text-xl sm:text-2xl font-bold text-primary-900 mb-5 text-balance text-center">
            {c.overTitle}
          </h2>
          <div className="space-y-4 text-sm text-primary-700 leading-relaxed text-left">
            <p>{c.overP1}</p>
            <p>{c.overP2}</p>
            <p>{c.overP3}</p>
          </div>
          <Link
            href="/waarom-benji"
            className="inline-flex items-center gap-1.5 mt-5 text-sm font-medium hover:opacity-80 transition-opacity"
            style={{ color: "#7ec8e3" }}
          >
            Waarom Benji?
            <IconArrow />
          </Link>
        </div>
      </section>

      {/* Blokken: "Waar kan ik je mee helpen?" */}
      <section className="bg-primary-50">
        <div className="max-w-5xl mx-auto px-6 py-16 sm:py-20">
        <h2 className="text-2xl sm:text-3xl font-bold text-primary-900 text-center mb-3 text-balance">
          {c.blokkenTitel}
        </h2>
        <p className="text-primary-600 text-center mb-12 max-w-lg mx-auto text-balance">
          {c.blokkenSubtitel}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {helpBlokken.map((blok, i) => {
            const Icon = HELP_ICONS[blok.icon] ?? IconChat;
            return (
              <Link
                key={i}
                href={blok.url || "#"}
                className="group relative flex flex-col bg-white border border-primary-100 rounded-2xl p-6 hover:shadow-md hover:border-primary-300 transition-all"
              >
                <div className={`w-12 h-12 rounded-xl ${blokKleuren[i % blokKleuren.length]} text-white flex items-center justify-center mb-4 flex-shrink-0`}>
                  <Icon />
                </div>
                <h3 className="text-base font-semibold mb-2 text-balance" style={{ color: "#F0B429" }}>{blok.titel}</h3>
                <p className="text-sm text-primary-600 leading-relaxed flex-1 text-balance">{blok.tekst}</p>
                {blok.cta && (
                  <div className="mt-5 text-sm font-medium text-primary-700 flex items-center gap-1.5 group-hover:gap-2.5 transition-all">
                    {blok.cta}
                    <IconArrow />
                  </div>
                )}
              </Link>
            );
          })}
        </div>
        </div>
      </section>

      {/* Kenmerken strip */}
      <section className="bg-primary-900">
        <div className="max-w-5xl mx-auto px-6 py-14">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
            {KENMERKEN.map((k) => (
              <div key={k.titel} className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-primary-800 text-primary-300 flex items-center justify-center flex-shrink-0">
                  {k.icon}
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white mb-1">{k.titel}</h3>
                  <p className="text-sm text-primary-300 leading-relaxed">{k.tekst}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Zij aan Zij: de stap na Benji */}
      <section className="bg-white border-y border-primary-100">
        <div className="max-w-3xl mx-auto px-6 py-16 sm:py-20 text-center">
          <p className="text-sm font-semibold mb-3 tracking-wide" style={{ color: "#4a7c59" }}>
            {metRegelafbrekingen(c.zazLabel)}
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-primary-900 mb-4 text-balance">
            {c.zazTitel}
          </h2>
          <p className="text-primary-600 leading-relaxed max-w-xl mx-auto text-balance">
            {c.zazTekst}
          </p>
          {c.zazCtaUrl ? (
            <Link
              href={c.zazCtaUrl}
              className="mt-8 inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm text-white transition-colors hover:opacity-90"
              style={{ backgroundColor: "#4a7c59" }}
            >
              {c.zazCta}
              <span aria-hidden="true">→</span>
            </Link>
          ) : (
            <div
              className="mt-8 inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm border cursor-default select-none"
              style={{ backgroundColor: "#f0f5f1", color: "#4a7c59", borderColor: "#cfe0d5" }}
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "#4a7c59" }} aria-hidden="true" />
              {c.zazCta}
            </div>
          )}
          {c.zazMicro && (
            <p className="mt-3 text-xs text-primary-400 max-w-sm mx-auto text-balance">
              {c.zazMicro}
            </p>
          )}
        </div>
      </section>

      {/* Laatste artikelen per thema */}
      {(laatsteArtikelen as any[]).length > 0 && (
        <section className="bg-primary-50 border-t border-primary-100">
          <div className="max-w-5xl mx-auto px-6 py-16 sm:py-20">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary-400 text-center mb-2">Om te lezen</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-primary-900 text-center mb-3 text-balance">
              Woorden die kunnen helpen
            </h2>
            <p className="text-primary-600 text-center mb-12 max-w-lg mx-auto text-balance">
              Verhalen en artikelen over verdriet, verlies en eenzaamheid. Lees op je eigen tempo.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {(laatsteArtikelen as any[]).map((a) => (
                <Link
                  key={a.slug}
                  href={`/blog/${a.slug}`}
                  className="group bg-white rounded-2xl border border-primary-100 overflow-hidden hover:shadow-md hover:border-primary-300 transition-all flex flex-col"
                >
                  {a.coverImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.coverImageUrl} alt={a.title} loading="lazy" decoding="async" className="w-full h-40 object-cover" />
                  ) : (
                    <div className="w-full h-40 bg-gradient-to-br from-primary-100 to-primary-200" />
                  )}
                  <div className="p-5 flex flex-col flex-1">
                    <span className="text-xs font-medium text-primary-500 mb-2 line-clamp-1">{a.pillarTitle}</span>
                    <h3 className="font-semibold text-primary-900 leading-snug mb-2 text-balance group-hover:text-primary-700 transition-colors">{a.title}</h3>
                    {a.excerpt && <p className="text-sm text-primary-600 line-clamp-2 flex-1">{a.excerpt}</p>}
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary-700 group-hover:gap-2 transition-all">Lees verder<IconArrow /></span>
                  </div>
                </Link>
              ))}
            </div>
            <div className="mt-10 text-center">
              <Link href="/blog" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-700 border border-primary-200 rounded-xl px-5 py-2.5 hover:bg-white hover:border-primary-300 transition-colors">
                Bekijk alle artikelen<IconArrow />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* FAQ */}
      <section className="max-w-3xl mx-auto px-6 py-16 sm:py-20">
        <h2 className="text-2xl sm:text-3xl font-bold text-primary-900 text-center mb-2 text-balance">
          Veelgestelde vragen over Benji
        </h2>
        <p className="text-primary-500 text-center mb-10 text-sm">
          Goed om te weten voordat je begint.
        </p>

        <div className="space-y-3">
          {faqToShow.map((item) => (
            <details
              key={item.vraag}
              className="group bg-white border border-[#F0B429] rounded-2xl overflow-hidden"
            >
              <summary className="flex items-center justify-between gap-4 px-6 py-5 cursor-pointer list-none select-none hover:bg-primary-50 transition-colors">
                <span className="text-sm sm:text-base font-semibold text-primary-900 text-balance pr-2">
                  {item.vraag}
                </span>
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center text-lg font-light leading-none group-open:rotate-45 transition-transform">
                  +
                </span>
              </summary>
              <div className="px-6 pb-5 pt-1 space-y-2">
                <div className="text-sm text-primary-600 leading-relaxed space-y-2">
                  {item.antwoord.split("\n\n").map((para, pi) => (
                    <p key={pi}>
                      {para.split("\n").map((line, li, arr) => (
                        <span key={li}>{line}{li < arr.length - 1 && <br />}</span>
                      ))}
                    </p>
                  ))}
                </div>
                {item.link && (
                  <Link
                    href={item.link.href}
                    className="inline-flex items-center gap-1 text-sm font-medium text-primary-700 hover:text-primary-900 transition-colors"
                  >
                    {item.link.tekst}
                    <IconArrow />
                  </Link>
                )}
              </div>
            </details>
          ))}
        </div>
      </section>

      {/* Tweede CTA */}
      <section className="bg-primary-50 border-y border-primary-100">
        <div className="max-w-4xl mx-auto px-6 py-16 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-primary-900 mb-4 text-balance">
            {c.ctaTitel}
          </h2>
          <p className="text-primary-600 mb-8 max-w-sm mx-auto text-balance">
            {c.ctaTekst}
          </p>
          <Link
            href="/benji"
            className="inline-flex items-center gap-2 px-8 py-4 bg-primary-800 text-white font-semibold rounded-xl hover:bg-primary-700 transition-colors shadow text-base"
          >
            <IconChat />
            {c.ctaKnop}
          </Link>
        </div>
      </section>

      {/* Socials */}
      <section className="bg-white border-b border-primary-100">
        <div className="max-w-2xl mx-auto px-6 pb-10 pt-6 text-center">
          <div className="flex items-center justify-center gap-5">
            <a
              href="https://www.instagram.com/talkto_benji/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Volg Talk To Benji op Instagram"
              className="text-primary-700 hover:text-primary-900 transition-colors"
            >
              <Instagram size={22} />
            </a>
            <a
              href="https://www.facebook.com/profile.php?id=61583574235175"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Volg Talk To Benji op Facebook"
              className="text-primary-700 hover:text-primary-900 transition-colors"
            >
              <Facebook size={22} />
            </a>
          </div>
        </div>
      </section>

      {/* Troostplek band (online gedenkplek) */}
      <section className="bg-gradient-to-b from-[#faf7f2] to-[#eef1f5] border-t border-stone-200">
        <div className="max-w-3xl mx-auto px-6 py-14 sm:py-16 text-center">
          <p className="text-[12px] font-semibold uppercase tracking-[0.15em] text-[#6aa9d6] mb-2">
            Online gedenkplek
          </p>
          <h2
            style={{ fontFamily: '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, Cambria, "Times New Roman", serif' }}
            className="text-2xl sm:text-3xl text-stone-800 mb-3"
          >
            Maak een Troostplek
          </h2>
          <p className="text-stone-500 text-[15px] leading-relaxed max-w-md mx-auto mb-8 [text-wrap:balance]">
            Een warme, deelbare plek online om foto&apos;s en herinneringen te bewaren, en waar familie en vrienden een lief woord kunnen achterlaten.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/gedenkplek"
              className="w-full sm:w-auto inline-flex items-center justify-center px-7 py-3.5 rounded-xl bg-[#6aa9d6] text-white font-semibold text-sm shadow-sm transition hover:bg-[#5a97c4]"
            >
              Voor een huisdier
            </Link>
            <Link
              href="/gedenkplek-voor-een-dierbare"
              className="w-full sm:w-auto inline-flex items-center justify-center px-7 py-3.5 rounded-xl border border-[#6aa9d6] bg-white text-[#6aa9d6] font-semibold text-sm transition hover:bg-[#f2f8fc]"
            >
              Voor een dierbare
            </Link>
          </div>
        </div>
      </section>

      <SiteFooter />
      <HouvasteKnop />
    </div>
  );
}
