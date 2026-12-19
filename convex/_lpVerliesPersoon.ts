/**
 * Eenmalige helper: zet /lp/verlies-persoon ("verlies van iemand - NA") om naar
 * de nieuwe tekst (v1), zelfde opbouw als /lp/verlies-huisdier.
 * - nieuw hero/herkenning/band/ditkrijgje/offer/final + nieuw "Over Ien"-blok
 * - "kern" (Waar sta je bij stil) wordt "stappen" (Zo verlopen de acht weken)
 * - account-carrousel eruit
 * - FAQ: 2 nieuwe vragen + Q3-9 gekopieerd van de huisdierpagina (live)
 * - accentkleur terracotta #9A5136, nieuwe paginatitel + meta
 * Garantie overal 14 dagen (conform de keuze in de chat; de spec noemde nog 7).
 * Idempotent; na uitvoeren verwijderen.
 */
import { internalMutation } from "./_generated/server";

const URL = "/betalen/niet-alleen?type=persoon";

export const apply = internalMutation({
  args: {},
  handler: async (ctx) => {
    const huis = await ctx.db
      .query("blokPaginas")
      .withIndex("by_slug", (q) => q.eq("slug", "verlies-huisdier"))
      .first();
    if (!huis) throw new Error("Huisdierpagina niet gevonden (nodig voor FAQ).");
    const huisBlocks = JSON.parse(huis.blocksJson);
    const huisFaq = huisBlocks.find((b: any) => b.type === "faq");
    // Q3-9 = huisdier faq-items index 2 t/m 8 (Hoe krijg ik de berichten? ... Benji praten?)
    const gedeeldeFaq = (huisFaq?.items ?? []).slice(2, 9);

    const page = await ctx.db
      .query("blokPaginas")
      .withIndex("by_slug", (q) => q.eq("slug", "verlies-persoon"))
      .first();
    if (!page) throw new Error("verlies-persoon niet gevonden.");
    const oud = JSON.parse(page.blocksJson);
    const header = oud.find((b: any) => b.type === "header") ?? {
      key: "header", type: "header", logo: "/images/benji-logo-2.png", merk: "Talk To Benji", sub: "Niet Alleen",
    };

    const p = (tekst: string) => ({ soort: "", tekst });

    const blocks = [
      header,
      {
        key: "hero", type: "hero",
        eyebrow: "VOOR WIE IEMAND MIST DIE ER NIET MEER IS",
        titel1: "Je pakt je telefoon om het te vertellen.",
        titel2: "En dan weet je het weer.",
        body: [
          p("Even was je het vergeten. Heel even maar."),
          p("Na het afscheid was er van alles. Mensen kwamen langs, er kwamen kaarten, er werd naar je gevraagd."),
          p("Nu gaat iedereen weer door. Er wordt minder naar gevraagd. En jij zegt “gaat wel”, omdat je niet weet wat je anders moet zeggen."),
          p("Maar het gemis is niet minder geworden. Soms begint het nu pas echt."),
          p("En als er nergens meer ruimte voor is, draag je het alleen. Verdriet dat geen plek krijgt, gaat niet vanzelf weg. Het zakt weg, en komt terug als je het niet verwacht."),
          p("Niet Alleen is een programma van acht weken dat je die plek wél geeft. 30 berichten, elk met een vraag of opdracht die je stap voor stap verder helpt met je gemis. En Benji is er dag en nacht voor alles daartussen."),
        ],
        ctaText: "Begin met Niet Alleen",
        ctaUrl: URL,
        micro: "€49 eenmalig. Je eerste bericht krijg je direct. Niet tevreden binnen 14 dagen? Dan krijg je je geld terug.",
        afbeelding: "/images/lp/cafe-dorp.jpg",
        facts: "",
      },
      {
        key: "herkenning", type: "herkenning", achtergrond: "paper",
        eyebrow: "MISSCHIEN HERKEN JE DIT",
        titel: "Het gemis zit in de gewone dingen.",
        lead: "En in wat mensen om je heen zeggen. Of juist niet meer zeggen.",
        voices: [
          "Zijn of haar naam staat nog in je telefoon. Verwijderen kun je niet.",
          "Op een verjaardag of een gewone zondag zie je ineens wie er ontbreekt.",
          "Iemand vraagt of het “alweer een beetje gaat”. Je zegt ja.",
          "In je familie gaat iedereen er anders mee om. En dus praat je er minder over.",
          "Je denkt aan wat je nog had willen zeggen. Of had willen vragen.",
        ],
        pull: "Je verdriet mag er zijn. Precies zoals het is.",
      },
      {
        key: "ien", type: "ien", achtergrond: "",
        eyebrow: "WAAROM IK DIT MAAKTE",
        titel: "Twee keer afscheid. Twee keer anders.",
        foto: "",
        paras: [
          "Ik ben Ien. Ik woon al veertien jaar in Zweden, samen met de liefde van mijn leven. In de loop der jaren heb ik veel verlies gekend.",
          "Mijn vader werd 92. Een respectabele leeftijd, en het is goed zo. Alleen is het nog steeds vreemd dat hij er niet meer is. Je hebt hem zo lang bij je gehad.",
          "Mijn schoonzus was pas 64. Dat is heel anders.",
          "Ik zag het verdriet van haar man en haar kinderen, van haar broers en zussen. En ik zag hoe iedereen er op zijn eigen manier mee omging.",
          "Er is niet één manier om iemand te missen. Ook niet binnen één familie.",
          "Het is uit dat verdriet, en uit alles wat ik daarna heb geleerd over hoe verlies werkt, dat ik Talk To Benji heb gebouwd. En Niet Alleen.",
          "Niet omdat ik alle antwoorden heb. Maar omdat ik weet hoe het voelt als de wereld gewoon doorgaat terwijl jij nog midden in iets zit.",
          "Je bent hier op de goede plek.",
        ],
      },
      {
        key: "band", type: "band", achtergrond: "band",
        eyebrow: "WAAROM DIT ERTOE DOET",
        titel: "Rouw duurt langer dan de aandacht ervoor.",
        stack: [
          "In de eerste weken is er ruimte: een afscheid, kaarten, mensen die vragen hoe het gaat. Daarna gaat iedereen weer door.",
          "Het gemis gaat niet mee in dat tempo. Vaak wordt het juist zwaarder als het om je heen stil wordt.",
          "Niet Alleen geeft je acht weken lang een vaste plek voor dat gemis, juist in de tijd dat niemand er meer naar vraagt.",
        ],
        kicker: "Om de dag, omdat rouw in golven komt: een dag met aandacht voor je gemis, een dag om gewoon te leven. Eerst kwamen de berichten elke dag, maar dat bleek te veel.",
        sub: "",
      },
      {
        key: "stappen", type: "stappen", achtergrond: "",
        eyebrow: "ZO VERLOPEN DE ACHT WEKEN",
        titel: "30 momenten, met een opbouw.",
        lead: "Elk bericht gaat verder waar het vorige stopte. Om de dag één vraag of opdracht, zodat je niet zelf hoeft te bedenken waar je begint.",
        steps: [
          { kop: "Week 1 en 2 · Erkennen wat er is", tekst: "Hoe het nu echt met je gaat. Het moment waarop alles veranderde. De leegte die je elke dag tegenkomt, en hoe je lichaam het verdriet draagt." },
          { kop: "Week 3 en 4 · Herinneren", tekst: "Een gewone dag samen. Iets wat je nooit wilt vergeten, iets waar je om moest lachen. Wat onafgemaakt is gebleven, en wat hij of zij jou heeft gegeven." },
          { kop: "Week 5 en 6 · Wat het met je doet", tekst: "Hoe dit verlies je heeft veranderd. Wat je van hem of haar hebt geleerd, en wat hij of zij nu tegen je zou zeggen. Ook de gevoelens waar niemand naar vraagt: waar je boos op bent, en wat je bang maakt." },
          { kop: "Week 7 en 8 · Verder, met hem of haar bij je", tekst: "Wat draaglijker is geworden. Wat je wilt loslaten, zoals schuldgevoel of twijfel. Een brief aan hem of haar, en op de laatste dag een brief aan jezelf." },
        ],
        slot: "Er is geen goed of fout antwoord. Maar elke stap bouwt voort op de vorige.",
      },
      {
        key: "ditkrijgje", type: "ditkrijgje",
        eyebrow: "DIT KRIJG JE",
        titel: "Acht weken lang loop je het niet alleen.",
        lead: "Het doel is niet dat je iemand loslaat. Wel dat je hem of haar kunt meenemen, zonder dat het gemis alles overneemt.",
        items: [
          { kop: "30 berichten met een vaste opbouw", tekst: "Om de dag een bericht in je mail, met een vraag of opdracht. Van erkennen wat er is, via herinneren, naar verder met hem of haar bij je." },
          { kop: "Benji, dag en nacht", tekst: "Voor de momenten waarop het gemis ineens opkomt, ook om drie uur 's nachts, als je niemand wakker wilt maken. Je kunt met Benji verder praten over wat een bericht bij je losmaakt." },
          { kop: "Ruimte, ook als anderen al verder zijn", tekst: "Hier hoeft het niet over te zijn. Je hoeft niet uit te leggen waarom het na maanden, of na jaren, nog zo voelt." },
          { kop: "Een verhaal om te bewaren", tekst: "Alles wat je schrijft en deelt staat in Mijn plek. Na acht weken heb je zo een verhaal over hem of haar, en over jezelf, dat van jou blijft en dat je kunt teruglezen wanneer je wilt." },
        ],
      },
      {
        key: "ervaringen", type: "ervaringen", achtergrond: "paper",
        eyebrow: "WAT ANDEREN ERVAREN",
        titel: "Gewoon iemand die het begrijpt.",
        quotes: [
          { bron: "Dian, ik mis je Harold 🤍", img: "", tekst: "Voor het eerst hoefde ik niet uit te leggen waarom het na 8 jaar nog steeds pijn doet. Iedereen denkt dat het wel goed met me gaat en ik wil niemand belasten. Fijn dat ik alles heb gedeeld dat heeft enorm opgelucht. Ik durf er nu ook makkelijker over te beginnen en merk dat anderen dit helemaal niet erg vinden maar alleen moeilijk om het zelf eerst te vragen. Het gemis blijft maar het delen helpt." },
          { bron: "Ik verloor mijn lieve Rineke, Marinus", img: "", tekst: "Geen adviezen, geen 'geef het tijd'. Gewoon ruimte voor wat er was." },
          { bron: "Liselot", img: "", tekst: "Iedere keer dat ene moment gaf me het gevoel dat er iemand aan me dacht." },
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
          { vraag: "Ik dacht dat het nu wel minder zou worden. Is het raar dat het nog zo zwaar is?", antwoord: "Nee. Rouw houdt zich niet aan een schema. Juist als de eerste drukte voorbij is en iedereen weer doorgaat, komt het gemis vaak harder binnen. Dat zegt niets over hoe je het doet. Het zegt iets over wie je mist." },
          { vraag: "Het is al lang geleden. Is dit dan nog iets voor mij?", antwoord: "Ja. Of het nu een paar maanden of een paar jaar geleden is: gemis kan blijven, ook als je je leven weer hebt opgepakt. De berichten helpen je stil te staan bij wie je mist, en bij hoe het nu met je gaat." },
          ...gedeeldeFaq,
        ],
      },
      {
        key: "final", type: "final", achtergrond: "band",
        eyebrow: "TOT SLOT",
        titel: "Je mist iemand. En je hoeft het niet stil te dragen.",
        sub: "Je kunt wachten tot het vanzelf zachter wordt. Of je geeft je gemis de komende acht weken de ruimte die het om je heen niet meer krijgt.",
        ctaText: "Begin met Niet Alleen",
        ctaUrl: URL,
        micro: "€49 eenmalig. Je eerste bericht krijg je direct. Niet tevreden binnen 14 dagen? Geld terug.",
      },
    ];

    await ctx.db.patch(page._id, {
      pageTitle: "Verlies van een dierbare | Niet Alleen met Benji",
      metaDescription: "Acht weken houvast als je iemand mist die er niet meer is: 30 berichten met een vraag of opdracht, en Benji erbij, dag en nacht. In je eigen tempo.",
      accentKleur: "#9A5136",
      blocksJson: JSON.stringify(blocks),
      updatedAt: Date.now(),
    });

    return { blokken: blocks.length, gedeeldeFaqAangevuld: gedeeldeFaq.length };
  },
});
