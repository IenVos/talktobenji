import { internalMutation } from "./_generated/server";

/**
 * EENMALIGE helper: herschrijf de LP /lp/verlies-huisdier naar het v2-model
 * (lp-verlies-huisdier-v2.md). Bewaart bloksleutels/structuur, voegt een
 * "ien"-blok (Zorro) toe na herkenning en verwijdert het account-carrousel.
 * Draai met: npx convex run _lpVerliesHuisdier:apply --prod
 * Daarna dit bestand weer verwijderen.
 */
export const apply = internalMutation({
  args: {},
  handler: async (ctx) => {
    const rec = await ctx.db
      .query("blokPaginas")
      .withIndex("by_slug", (q) => q.eq("slug", "verlies-huisdier"))
      .unique();
    if (!rec) throw new Error("blokPagina 'verlies-huisdier' niet gevonden");

    const blocks: any[] = JSON.parse(rec.blocksJson);
    const byType = (t: string) => blocks.find((b) => b.type === t);
    const log: string[] = [];

    // ── header: ongewijzigd ──
    const header = byType("header");

    // ── hero ──
    const hero = byType("hero");
    hero.eyebrow = `Voor wie een dier verloor dat familie was`;
    hero.titel1 = `Je hoort de sleutel in het slot,`;
    hero.titel2 = `en heel even wacht je op het getik van pootjes op de vloer.`;
    hero.body = [
      { soort: "", tekst: `En dan is het stil.` },
      { soort: "", tekst: `De mand staat er nog. Of je hebt hem al opgeruimd, en dat voelt ook niet goed.` },
      { soort: "", tekst: `Je mist de kleine dingen. Het ritme van de dag. Iemand die altijd blij was dat je thuiskwam.` },
      { soort: "", tekst: `En misschien voelt het alsof je dit niet "groot genoeg" mag maken. Dus je zegt er minder over dan je eigenlijk zou willen.` },
      { soort: "", tekst: `Maar jouw verdriet is echt. En het verdient een plek.` },
      { soort: "", tekst: `Niet Alleen geeft je gemis acht weken lang die plek: om de dag een klein bericht in je mail, en Benji erbij, dag en nacht.` },
    ];
    hero.afbeelding = `/images/lp/lege-mand.jpg`;
    hero.ctaText = `Begin met Niet Alleen`;
    hero.micro = `€49 eenmalig. Je eerste bericht krijg je direct. Niet tevreden binnen 7 dagen? Dan krijg je je geld terug.`;
    hero.facts = ``;
    log.push("hero bijgewerkt");

    // ── herkenning ──
    const herk = byType("herkenning");
    herk.eyebrow = `Misschien herken je dit`;
    herk.titel = `Het huis is stiller dan je had verwacht.`;
    herk.lead = `Het gemis zit in de kleine dingen. En soms in wat mensen om je heen zeggen.`;
    herk.voices = [
      `Je kijkt nog steeds naar de plek waar hij of zij altijd lag.`,
      `Je pakt de riem of het voerbakje, en zet het weer neer.`,
      `Je vraagt je af of je aan het einde de goede keuze hebt gemaakt.`,
      `Iemand zegt dat het maar een dier was. Of dat je toch een nieuwe kunt nemen.`,
      `Dus huil je in de auto, of als er niemand thuis is.`,
    ];
    herk.pull = `Je verdriet mag er zijn. Precies zoals het is.`;
    log.push("herkenning bijgewerkt");

    // ── ien (NIEUW, na herkenning) ──
    const ien = {
      key: `ien-${Math.random().toString(36).slice(2, 8)}`,
      type: "ien",
      achtergrond: "",
      eyebrow: `Waarom ik dit maakte`,
      titel: `Een hond die Zorro heette.`,
      foto: `/images/lp/zorro-beeldje.png`,
      paras: [
        `Ik wil je iets vertellen over een hond die Zorro heette. Mijn hondje.`,
        `Ik ben Ien. Ik woon al veertien jaar in Zweden, samen met de liefde van mijn leven. In de loop der jaren heb ik veel verlies gekend. Een kindje dat er niet mocht zijn, een bedrijf dat we ondanks alles moesten loslaten. Verlies heeft me gevormd op manieren die ik niet altijd had gevraagd.`,
        `Maar het verlies dat me het meest is bijgebleven, begon op een gewone dag.`,
        `Zorro was negen jaar oud toen hij werd aangereden. Hij verloor zijn linkerachterpootje. De dierenarts was voorzichtig over wat Zorro nog zou kunnen.`,
        `Zorro dacht daar, gelukkig, anders over.`,
        `Hij liep. Hij kwispelde. Elke ochtend stond hij bij de deur te wachten, op drie pootjes en met een hart zo groot als een huis.`,
        `We hebben hem daarna nog acht jaar gehad.`,
        `Op 22 maart 2016 overleed hij. Hij werd zeventien jaar oud.`,
        `Ergens in huis staat een bronzen beeldje van Zorro. Liggend, zijn blik naar buiten gericht, alsof hij nog steeds op iets wacht.`,
        `Ik mis hem nog steeds.`,
        `Zorro was niet de enige. Ik heb honden, poezen en paarden verloren. Elke keer is het hartverscheurend. Soms is het bijna een reden om er geen meer te nemen.`,
        `Het is uit dat verdriet, en uit alles wat ik daarna heb geleerd over hoe verlies werkt, dat ik Talk To Benji heb gebouwd. En Niet Alleen.`,
        `Niet omdat ik alle antwoorden heb. Maar omdat ik weet hoe het voelt als de wereld gewoon doorgaat terwijl jij nog midden in iets zit.`,
        `Je bent hier op de goede plek.`,
      ],
    };
    log.push("ien-blok (Zorro) toegevoegd");

    // ── band: "waarom om de dag" ──
    const band = byType("band");
    band.eyebrow = `Waarom om de dag`;
    band.titel = `Niet wegstoppen. Er ook niet in verdwijnen.`;
    band.lead = ``;
    band.stack = [
      `Rouw komt in golven. Het ene moment mis je je dier zo erg dat het pijn doet, het volgende moment moet je gewoon boodschappen doen.`,
      `Rouwonderzoekers zien dat juist die afwisseling helpt: tijd voor je gemis, en tijd voor het gewone leven.`,
      `Daarom komt Niet Alleen om de dag. Eerst kwamen de berichten elke dag, maar dat bleek te veel.`,
    ];
    band.kicker = `Eén dag een klein moment voor je dier. De volgende dag gewoon leven. **Zo krijgt je verdriet een plek, zonder dat het je dagen overneemt.**`;
    band.sub = ``;
    log.push("band bijgewerkt");

    // ── kern: "Waar sta je bij stil" + 4e vraag ──
    const kern = byType("kern");
    kern.naast = [
      `Waar denk je aan als het stil is in huis?`,
      `Wanneer voelde jullie band het sterkst?`,
      `Wat zou je nog tegen hem of haar willen zeggen?`,
      `Wat deed hij of zij altijd, waar je om moest lachen?`,
    ];
    log.push("kern: 4e vraag toegevoegd");

    // ── ditkrijgje: 4 kaarten ──
    const dkj = byType("ditkrijgje");
    dkj.eyebrow = `Dit krijg je`;
    dkj.titel = `Acht weken lang loop je het niet alleen.`;
    dkj.items = [
      { kop: `Om de dag een bericht in je mail`, tekst: `Acht weken lang een korte gedachte of vraag over je dier en je gemis. Je hoeft niet zelf te bedenken waar je begint.` },
      { kop: `Ruimte om te missen én te herinneren`, tekst: `Voor het verdriet en voor de mooie herinneringen, zonder dat je hoeft uit te leggen waarom dit zo groot is.` },
      { kop: `Benji, dag en nacht`, tekst: `Voor de momenten waarop het gemis ineens opkomt. Ook om drie uur 's nachts, als je niemand wakker wilt maken.` },
      { kop: `Mijn plek, die van jou blijft`, tekst: `Je gesprekken met Benji, je notities en je herinneringen staan bij elkaar. Ook na de acht weken.` },
    ];
    log.push("ditkrijgje bijgewerkt (4 kaarten)");

    // ── ervaringen ──
    const erv = byType("ervaringen");
    erv.eyebrow = `Wat anderen ervaren`;
    erv.titel = `Gewoon iemand die het begrijpt.`;
    const marielle = (erv.quotes || []).find((q: any) => (q.bron || "").toLowerCase().startsWith("mari"));
    erv.quotes = [
      { bron: `Annelies`, tekst: `Iedereen zei dat het maar een hond was, maar hier voelde ik me eindelijk begrepen.`, img: "" },
      { bron: `Mariëlle`, tekst: marielle?.tekst || `Hier kon ik zeggen wat ik nergens anders kwijt kon, zonder dat iemand het probeerde op te lossen. Voor het eerst voelde mijn verdriet niet als iets om me voor te verontschuldigen.`, img: marielle?.img || "" },
      { bron: `Sandra`, tekst: `Ik dacht dat ik het wel alleen kon. Maar elke keer gaf dat ene moment me het gevoel dat er iemand aan me dacht, en dat was genoeg.`, img: "" },
    ];
    log.push("ervaringen bijgewerkt (Annelies, Mariëlle, Sandra)");

    // ── offer (prijs) ──
    const offer = byType("offer");
    offer.bullets = [
      `Acht weken lang, om de dag een bericht in je mail`,
      `Ruimte voor herinneringen en gemis, in je eigen tempo`,
      `Benji erbij, dag en nacht`,
      `Mijn plek, die van jou blijft`,
    ];
    offer.ctaText = `Begin met Niet Alleen`;
    offer.micro = `Je eerste bericht krijg je direct. Niet tevreden binnen 7 dagen? Dan krijg je je geld terug, ook als je al begonnen bent.`;
    log.push("offer bijgewerkt");

    // ── faq (9 vragen) ──
    const faq = byType("faq");
    const bestaandStop = (faq.items || []).find((it: any) => /stoppen/i.test(it.vraag || ""));
    faq.items = [
      { vraag: `Is het raar dat ik zo verdrietig ben om een dier?`, antwoord: `Nee. Je dier was er elke dag. Bij het opstaan, bij thuiskomen, op de bank. Het gemis zit in al die momenten tegelijk. Dat het zo groot voelt, zegt iets over hoe belangrijk hij of zij voor je was.` },
      { vraag: `Mijn dier is al een tijd geleden overleden. Is dit dan nog iets voor mij?`, antwoord: `Ja. Gemis houdt zich niet aan een termijn. Of het nu een paar weken of een paar jaar geleden is: de berichten helpen je stil te staan bij wat je dier voor je betekende, en bij hoe het nu met je gaat.` },
      { vraag: `Hoe krijg ik de berichten?`, antwoord: `Om de dag krijg je een bericht in je mail, acht weken lang. Je leest het wanneer het jou uitkomt. Wil je erover praten of iets opschrijven, dan doe je dat in Mijn plek, je eigen omgeving bij Talk To Benji. Daar staan ook je gesprekken met Benji en je herinneringen bij elkaar.` },
      { vraag: `Wat als ik een bericht oversla?`, antwoord: `Dan sla je het over. Er is geen goed of fout tempo en niets moet. Je kunt een bericht later rustig teruglezen, wanneer jij er klaar voor bent.` },
      { vraag: `Is dit niet gewoon een serie mailtjes?`, antwoord: `Het is een vaste reeks, en dat is bewust. De berichten zijn geschreven vanuit echt verlies en bouwen in acht weken rustig op, zodat je niet elke keer zelf hoeft te bedenken waar je begint. Wat er persoonlijk is, is wat jij ermee doet. En wil je praten over wat een bericht bij je losmaakt, dan reageert Benji op jouw verhaal, dag en nacht.` },
      { vraag: `Is dit therapie?`, antwoord: `Nee. Niet Alleen is een rustige plek om stil te staan bij je verlies, op jouw manier. Het vervangt geen professionele hulp. Merk je dat het verdriet te zwaar wordt, praat dan met je huisarts. Denk je aan zelfmoord, bel dan 113 Zelfmoordpreventie: 113 of gratis 0800-0113, dag en nacht. In België: Zelfmoordlijn 1813.` },
      { vraag: `Wie leest wat ik schrijf?`, antwoord: `Geen mens leest mee. Wat je schrijft is van jou en voor niemand anders zichtbaar. Om Benji te laten antwoorden, wordt wat je met hem deelt verwerkt door de AI-dienst erachter. Hoe dat werkt, lees je in ons [privacybeleid](/privacy).` },
      { vraag: `Wat als ik na acht weken wil stoppen?`, antwoord: bestaandStop?.antwoord || `Dan stop je gewoon, je zit nergens aan vast. Je kunt alles wat je hebt geschreven downloaden en bewaren.` },
      { vraag: `Kan ik ook eerst gewoon met Benji praten?`, antwoord: `Ja. Je eerste vijf gesprekken met Benji zijn gratis, zonder account. [Praat met Benji](/benji)` },
    ];
    log.push("faq bijgewerkt (9 vragen)");

    // ── final (slotband) ──
    const final = byType("final");
    final.eyebrow = `Tot slot`;
    final.titel = `Je verdriet om je dier is echt.\nEn je hoeft het niet stil te dragen.`;
    final.sub = `Je kunt het gemis laten liggen en kijken of het vanzelf zachter wordt. Dat mag. Of je geeft het om de dag een klein moment, acht weken lang.`;
    final.ctaText = `Begin met Niet Alleen`;
    final.micro = `€49 eenmalig. Je eerste bericht krijg je direct. Niet tevreden binnen 7 dagen? Geld terug.`;
    log.push("final bijgewerkt");

    // ── nieuwe, geordende blokkenreeks (account verwijderd, ien ingevoegd) ──
    const nieuw = [header, hero, herk, ien, band, kern, dkj, erv, offer, faq, final].filter(Boolean);
    log.push(`account-carrousel verwijderd; ${nieuw.length} blokken`);

    await ctx.db.patch(rec._id, {
      pageTitle: `Verlies van je huisdier | Niet Alleen met Benji`,
      accentKleur: `#9A5136`,
      blocksJson: JSON.stringify(nieuw),
      updatedAt: Date.now(),
    });

    return log;
  },
});
