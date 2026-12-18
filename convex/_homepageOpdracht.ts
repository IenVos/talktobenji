// Eenmalige helper voor de "homepage — één doel"-opdracht.
// Werkt de DB-teksten bij zodat ze admin-bewerkbaar blijven.
// Wordt na uitvoeren weer uit de codebase verwijderd.
import { internalMutation } from "./_generated/server";

const HP_TEXT: Record<string, string> = {
  heroSubtitle:
    "Talk To Benji is een AI-gesprekspartner voor mensen met rouw en verdriet. Dag en nacht, anoniem en zonder intake.",
  stap3Tekst:
    "Om 03:18 of op zondagmiddag. Met een gratis account onthoudt Benji jullie gesprekken, zodat je verdergaat waar je was en kunt terugkijken op wat je deelde.",
  overP1:
    "Ik ben Ien, oprichter van Talk To Benji. Ik vroeg me af waarom er voor mensen met verdriet zo weinig is dat echt laagdrempelig is. Geen wachtlijst, geen intake, geen afspraak. Gewoon iemand die luistert, ook om 03:18 's nachts.",
  overP2:
    "Benji is niet gemaakt om mensen te vervangen. Hij is gemaakt om ervoor te zorgen dat je op moeilijke momenten niet helemaal alleen hoeft te zijn.",
  overP3: "",
  ctaTekst:
    "Je eerste vijf gesprekken zijn gratis. Je hoeft je niet te registreren: begin gewoon, anoniem en meteen.",
};

const TESTI_QUOTES: Record<string, string> = {
  Marie: "Het helpt mij op de momenten dat ik niemand wil storen.",
  Thomas:
    "Eerst was het gek maar nu weet ik beter en vind het fijn dat Benji er altijd voor me is zonder me schuldig te voelen.",
  An: "Kan slecht slapen en dan is Benji er voor mij. Blij mee!",
};
const TESTI_ORDER: Record<string, number> = { Marie: 0, Thomas: 1, An: 2 };

const VEILIG_ANTWOORD =
  "Je hoeft geen naam, e-mailadres of account aan te maken om met Benji te praten. We verkopen je gegevens niet, gebruiken ze niet voor advertenties en niemand leest je gesprekken mee. Om Benji te laten werken, gebruiken we een paar vaste dienstverleners, zoals de AI-technologie achter Benji. Welke dat zijn, lees je in ons privacybeleid.\n\nMaak je een gratis account aan, dan bewaren we je gesprekken, zodat Benji kan onthouden wat je eerder deelde. Jij beslist zelf wat je vertelt, en wat niet.";

export const apply = internalMutation({
  args: {},
  handler: async (ctx) => {
    const report: string[] = [];

    // 1. Homepage-teksten (pageContent "homepage", JSON-string).
    const page = await ctx.db
      .query("pageContent")
      .withIndex("by_pageKey", (q) => q.eq("pageKey", "homepage"))
      .unique();
    if (page) {
      let content: Record<string, unknown> = {};
      try {
        content = JSON.parse(page.content);
      } catch {
        content = {};
      }
      for (const [k, v] of Object.entries(HP_TEXT)) content[k] = v;
      await ctx.db.patch(page._id, {
        content: JSON.stringify(content),
        updatedAt: Date.now(),
      });
      report.push(`homepage-teksten bijgewerkt (${Object.keys(HP_TEXT).length} velden)`);
    } else {
      report.push("LET OP: geen pageContent 'homepage' gevonden");
    }

    // 2. Testimonials: Marie, Thomas, An in die volgorde; Annemarie eraf.
    const testis = await ctx.db.query("testimonials").collect();
    for (const t of testis) {
      if (t.name === "Annemarie") {
        await ctx.db.patch(t._id, { isActive: false, updatedAt: Date.now() });
        report.push("Annemarie gedeactiveerd");
      } else if (t.name in TESTI_ORDER) {
        await ctx.db.patch(t._id, {
          quote: TESTI_QUOTES[t.name],
          order: TESTI_ORDER[t.name],
          isActive: true,
          updatedAt: Date.now(),
        });
        report.push(`${t.name} -> order ${TESTI_ORDER[t.name]}`);
      }
    }

    // 3. FAQ "Is het veilig ...": nieuw antwoord + link naar /privacy.
    const faqs = await ctx.db.query("homepageFaq").collect();
    const veilig = faqs.find(
      (f) => f.vraag === "Is het veilig om hier mijn verhaal te delen?",
    );
    if (veilig) {
      await ctx.db.patch(veilig._id, {
        antwoord: VEILIG_ANTWOORD,
        linkTekst: "Lees ons privacybeleid",
        linkHref: "/privacy",
      });
      report.push("FAQ 'veilig' bijgewerkt + /privacy-link");
    } else {
      report.push("LET OP: FAQ 'veilig' niet gevonden");
    }

    return report;
  },
});
