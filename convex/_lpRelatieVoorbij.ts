/**
 * Eenmalige helper: /lp/relatie-voorbij ("relatie voorbij - NA") -> nieuwe tekst (v1),
 * zelfde opbouw als de andere Niet Alleen-pagina's.
 * - LET OP: ervaringen-blok bewust WEGGELATEN (op verzoek, komt later)
 * - hero-afbeelding leeg (foto volgt nog)
 * - Over Ien met klein rond portret (avatar), zoals verlies-persoon
 * - kern -> stappen, account-carrousel eruit
 * - FAQ: 3 nieuwe + Q4-10 gekopieerd van de huisdierpagina (live)
 * - accent terracotta #9A5136, nieuwe titel/meta, garantie 14 dagen
 * Idempotent; na uitvoeren verwijderen.
 */
import { internalMutation } from "./_generated/server";

const URL = "/betalen/niet-alleen?type=relatie";

export const apply = internalMutation({
  args: {},
  handler: async (ctx) => {
    const huis = await ctx.db
      .query("blokPaginas")
      .withIndex("by_slug", (q) => q.eq("slug", "verlies-huisdier"))
      .first();
    if (!huis) throw new Error("Huisdierpagina niet gevonden (nodig voor FAQ).");
    const huisFaq = JSON.parse(huis.blocksJson).find((b: any) => b.type === "faq");
    const gedeeldeFaq = (huisFaq?.items ?? []).slice(2, 9); // Q4-10

    const page = await ctx.db
      .query("blokPaginas")
      .withIndex("by_slug", (q) => q.eq("slug", "relatie-voorbij"))
      .first();
    if (!page) throw new Error("relatie-voorbij niet gevonden.");
    const oud = JSON.parse(page.blocksJson);
    const header = oud.find((b: any) => b.type === "header") ?? {
      key: "header", type: "header", logo: "/images/benji-logo-2.png", merk: "Talk To Benji", sub: "Niet Alleen",
    };

    const p = (tekst: string) => ({ soort: "", tekst });

    const blocks = [
      header,
      {
        key: "hero", type: "hero",
        eyebrow: "VOOR WIE EEN RELATIE MOEST LOSLATEN",
        titel1: "Er is niemand overleden. Toch rouw je.",
        titel2: "Hier mag dat.",
        body: [
          p("Je relatie is voorbij. Maar je hoofd is dat nog niet."),
          p("Overdag red je je wel. 's Avonds speel je alles opnieuw af: waar het misging, wat je anders had kunnen doen, wat je nog had willen zeggen."),
          p("Om je heen zeggen ze dat je beter af bent. Dat er genoeg anderen zijn. Goed bedoeld, maar het maakt je verdriet kleiner dan het is."),
          p("En als er geen ruimte voor is, draag je het alleen. Verdriet dat geen plek krijgt, gaat niet vanzelf weg. Het zakt weg, en komt terug als je het niet verwacht."),
          p("Niet Alleen is een programma van acht weken dat je die plek wél geeft. 30 berichten, elk met een vraag of opdracht die je stap voor stap verder helpt met wat er voorbij is. En Benji is er dag en nacht voor alles daartussen."),
        ],
        ctaText: "Begin met Niet Alleen",
        ctaUrl: URL,
        micro: "€49 eenmalig. Je eerste bericht krijg je direct. Niet tevreden binnen 14 dagen? Dan krijg je je geld terug.",
        afbeelding: "",
        facts: "",
      },
      {
        key: "herkenning", type: "herkenning", achtergrond: "paper",
        eyebrow: "MISSCHIEN HERKEN JE DIT",
        titel: "Het verdriet zit in de gewone dingen.",
        lead: "En in wat mensen om je heen zeggen. Of juist niet meer vragen.",
        voices: [
          "Je telefoon laat je een foto zien van “drie jaar geleden vandaag”. Daar sta je dan, tussen de schappen in de supermarkt.",
          "Je ziet dat het leven van de ander gewoon doorgaat. Misschien al met iemand anders.",
          "Met de relatie verdween meer: zijn of haar familie, gedeelde vrienden, de plannen voor later.",
          "Iemand zegt dat je beter af bent. Je knikt.",
          "Ook als jij degene was die wegging, kan het gemis groot zijn. Dat snapt bijna niemand.",
        ],
        pull: "Je verdriet mag er zijn. Precies zoals het is.",
      },
      {
        key: "ien", type: "ien", achtergrond: "",
        eyebrow: "WAAROM IK DIT MAAKTE",
        titel: "Loslaten waar je in geloofde.",
        foto: "",
        avatar: "/images/lp/ien-portret.png",
        paras: [
          "Ik ben Ien. Ik woon al veertien jaar in Zweden, samen met de liefde van mijn leven. In de loop der jaren heb ik veel verlies gekend. Een kindje dat er niet mocht zijn. Een bedrijf dat we ondanks alles moesten loslaten.",
          "Ik weet hoe het is om iets op te geven waar je jaren in hebt geloofd en dat je samen hebt opgebouwd. Terwijl het er nog is. Alleen niet meer van jou.",
          "Het is uit dat verdriet, en uit alles wat ik daarna heb geleerd over hoe verlies werkt, dat ik Talk To Benji heb gebouwd. En Niet Alleen.",
          "Niet omdat ik alle antwoorden heb. Maar omdat ik weet hoe het voelt als de wereld gewoon doorgaat terwijl jij nog midden in iets zit.",
          "Je bent hier op de goede plek.",
        ],
      },
      {
        key: "band", type: "band", achtergrond: "band",
        eyebrow: "WAAROM DIT ERTOE DOET",
        titel: "Bij een breuk krijg je geen medeleven. Je krijgt advies.",
        stack: [
          "Als iemand overlijdt, is er een afscheid en komen er kaarten. Als een relatie eindigt, hoor je “je bent beter af” en “er zijn genoeg anderen”.",
          "Er is ook geen echt afscheid. De ander leeft verder, soms om de hoek, soms al met iemand nieuw. Dat maakt loslaten niet makkelijker, maar moeilijker.",
          "Niet Alleen geeft je acht weken lang een vaste plek voor dit verdriet, ook als niemand om je heen vindt dat het er nog mag zijn.",
        ],
        kicker: "Om de dag, omdat verdriet in golven komt: een dag met aandacht voor wat er voorbij is, een dag om gewoon te leven. Eerst kwamen de berichten elke dag, maar dat bleek te veel.",
        sub: "",
      },
      {
        key: "stappen", type: "stappen", achtergrond: "",
        eyebrow: "ZO VERLOPEN DE ACHT WEKEN",
        titel: "30 momenten, met een opbouw.",
        lead: "Elk bericht gaat verder waar het vorige stopte. Om de dag één vraag of opdracht, zodat je niet zelf hoeft te bedenken waar je begint.",
        steps: [
          { kop: "Week 1 en 2 · Erkennen wat er is", tekst: "Hoe het nu echt met je gaat. Het moment waarop alles veranderde. De leegte die je elke dag tegenkomt, en wat je de laatste tijd niet meer kunt." },
          { kop: "Week 3 en 4 · Wat er was", tekst: "Een gewone dag samen. Waar je samen om moest lachen. Wat onaf is gebleven. En een herinnering die pijn doet, maar die je toch koestert." },
          { kop: "Week 5 en 6 · Wat het met je doet", tekst: "Hoe deze breuk je heeft veranderd. Waar je boos op bent, en wat je bang maakt. En een moment waarop je even gewoon jezelf was." },
          { kop: "Week 7 en 8 · Verder, niet voorbij", tekst: "Wat je nodig hebt. Wat je loslaat, en wat je meeneemt. Een brief die je niet hoeft te versturen." },
        ],
        slot: "Er is geen goed of fout antwoord. Maar elke stap bouwt voort op de vorige.",
      },
      {
        key: "ditkrijgje", type: "ditkrijgje",
        eyebrow: "DIT KRIJG JE",
        titel: "Acht weken lang loop je het niet alleen.",
        lead: "Het doel is niet dat je de ander vergeet, of dat je er snel overheen bent. Wel dat je verder kunt, met wat deze relatie je heeft gegeven, zonder dat het gemis alles overneemt.",
        items: [
          { kop: "30 berichten met een vaste opbouw", tekst: "Om de dag een bericht in je mail, met een vraag of opdracht. Van erkennen wat er is, via wat er was, naar verder: niet voorbij, maar ermee." },
          { kop: "Benji, dag en nacht", tekst: "Voor de avonden waarop je hoofd niet stil wordt. Of voor het moment waarop je op het punt staat de ander een bericht te sturen." },
          { kop: "Ruimte zonder advies", tekst: "Hier zegt niemand dat je beter af bent of dat het tijd wordt. Ook hoop dat het nog goedkomt mag er zijn." },
          { kop: "Een verhaal om te bewaren", tekst: "Alles wat je schrijft en deelt staat in Mijn plek. Na acht weken heb je zo een verhaal over deze relatie, en over jezelf, dat van jou blijft en dat je kunt teruglezen wanneer je wilt." },
        ],
      },
      {
        key: "aanbod", type: "offer", anchor: "aanbod",
        introLabel: "Wat als je het niet stil hoeft te dragen?",
        prijs: "€49",
        prijsSub: "eenmalig · 8 weken",
        bullets: [
          "30 berichten in acht weken, elk met een vraag of opdracht",
          "Een vaste opbouw, in je eigen tempo",
          "Benji erbij, dag en nacht",
          "Alles wat je schreef blijft van jou, ook na de acht weken",
        ],
        ctaText: "Begin met Niet Alleen",
        ctaUrl: URL,
        micro: "Je eerste bericht krijg je direct. Niet tevreden binnen 14 dagen? Dan krijg je je geld terug, ook als je al begonnen bent. Wat je al hebt geschreven, blijft van jou.",
      },
      {
        key: "faq", type: "faq", achtergrond: "paper",
        eyebrow: "Veelgestelde vragen",
        titel: "Veelgestelde vragen",
        items: [
          { vraag: "Doe ik hier niet overdreven over? Er is toch niemand overleden.", antwoord: "Nee. Je verliest iemand die er elke dag was, en vaak ook een thuis, gedeelde vrienden en de toekomst die je samen voor je zag. Dat is een echt verlies, ook als de ander nog leeft. Soms is het juist zwaarder, omdat er geen afscheid is." },
          { vraag: "Wat als ik nog hoop dat het goedkomt?", antwoord: "Dan mag dat er zijn. Niet Alleen vraagt niet of je al verder bent en zegt nergens dat het tijd wordt. De berichten gaan over hoe het nu met jou gaat, hoe het ook afloopt." },
          { vraag: "Ik heb het zelf uitgemaakt. Is dit dan ook voor mij?", antwoord: "Ja. Ook als het jouw keuze was, kun je missen wat er was. Twijfel en schuldgevoel horen daar vaak bij. Hier hoef je niet uit te leggen waarom je verdrietig bent om iets wat je zelf hebt beëindigd." },
          ...gedeeldeFaq,
        ],
      },
      {
        key: "final", type: "final", achtergrond: "band",
        eyebrow: "TOT SLOT",
        titel: "Je relatie is voorbij. Je verdriet mag er nog zijn.",
        sub: "Je kunt wachten tot het vanzelf zachter wordt. Of je geeft het de komende acht weken de ruimte die het om je heen niet krijgt.",
        ctaText: "Begin met Niet Alleen",
        ctaUrl: URL,
        micro: "€49 eenmalig. Je eerste bericht krijg je direct. Niet tevreden binnen 14 dagen? Geld terug.",
      },
    ];

    await ctx.db.patch(page._id, {
      pageTitle: "Na een relatiebreuk of scheiding | Niet Alleen met Benji",
      metaDescription: "Je relatie is voorbij, maar je hoofd nog niet. Acht weken houvast na een breuk of scheiding: 30 berichten met een vraag of opdracht, en Benji erbij, dag en nacht.",
      accentKleur: "#9A5136",
      blocksJson: JSON.stringify(blocks),
      updatedAt: Date.now(),
    });

    // read-after-write controle
    const na = await ctx.db.get(page._id);
    const types = JSON.parse(na!.blocksJson).map((b: any) => b.type);
    return { blokken: blocks.length, types, faqItems: 3 + gedeeldeFaq.length };
  },
});
