import { internalMutation } from "./_generated/server";

/**
 * EENMALIGE helper: herziening v2(1) van /lp/verlies-huisdier.
 * Programma niet meer "klein" gemaakt, band = "waarom dit ertoe doet",
 * 28 berichten, nieuwe kaarten, zelfmoord-zin uit FAQ "Is dit therapie?".
 * Draai: npx convex run _lpVerliesHuisdier2:apply --prod ; daarna verwijderen.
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

    // ── hero ──
    const hero = byType("hero");
    hero.body = [
      { soort: "", tekst: `En dan is het stil.` },
      { soort: "", tekst: `De mand staat er nog. Of je hebt hem al opgeruimd, en dat voelt ook niet goed.` },
      { soort: "", tekst: `Je mist de kleine dingen. Het ritme van de dag. Iemand die altijd blij was dat je thuiskwam.` },
      { soort: "", tekst: `En misschien voelt het alsof je dit niet "groot genoeg" mag maken. Dus je zegt er minder over dan je eigenlijk zou willen.` },
      { soort: "", tekst: `Maar jouw verdriet is echt.` },
      { soort: "", tekst: `Alleen: als niemand om je heen er ruimte voor maakt, draag je het alleen. En verdriet dat geen plek krijgt, gaat niet vanzelf weg. Het zakt weg, en komt terug als je het niet verwacht.` },
      { soort: "", tekst: `Niet Alleen is een programma van acht weken dat je die ruimte wél geeft. 28 berichten, elk met een vraag of opdracht die je stap voor stap verder helpt met je gemis. En Benji is er dag en nacht voor alles daartussen.` },
    ];
    log.push("hero bijgewerkt");

    // ── band: "waarom dit ertoe doet" ──
    const band = byType("band");
    band.eyebrow = `Waarom dit ertoe doet`;
    band.titel = `Verdriet om een dier krijgt zelden de ruimte die het nodig heeft.`;
    band.lead = ``;
    band.stack = [
      `Als er een mens overlijdt, komen er kaarten, een afscheid en mensen die vragen hoe het gaat. Bij een dier houdt dat vaak na een paar dagen op.`,
      `Verdriet dat niet erkend wordt, kan juist zwaarder zijn, omdat je het alleen draagt.`,
      `Niet Alleen geeft je acht weken lang wat je omgeving je niet geeft: erkenning, ruimte en een vaste plek om er iets mee te doen.`,
    ];
    band.kicker = `Om de dag, omdat rouw in golven komt: een dag met aandacht voor je gemis, een dag om gewoon te leven. Eerst kwamen de berichten elke dag, maar dat bleek te veel.`;
    band.sub = ``;
    log.push("band bijgewerkt (waarom dit ertoe doet)");

    // ── kern ──
    const kern = byType("kern");
    kern.naastLabel = `Vragen die je verder helpen, bijvoorbeeld:`;
    kern.slot = `Er is geen goed of fout antwoord. Maar elke vraag brengt je een stap verder.`;
    log.push("kern bijgewerkt (intro + slot)");

    // ── ditkrijgje ──
    const dkj = byType("ditkrijgje");
    dkj.lead = `Het doel is niet dat je je dier vergeet. Wel dat je hem of haar kunt meenemen, zonder dat het gemis alles overneemt.`;
    dkj.items = [
      { kop: `28 berichten met een vaste opbouw`, tekst: `Om de dag een bericht in je mail, met een vraag of opdracht. Ze bouwen in acht weken op, zodat je niet zelf hoeft te bedenken waar je begint en elke stap op de vorige voortbouwt.` },
      { kop: `Benji, dag en nacht`, tekst: `Voor de momenten waarop het gemis ineens opkomt, ook om drie uur 's nachts, als je niemand wakker wilt maken. Je kunt met Benji verder praten over wat een bericht bij je losmaakt.` },
      { kop: `Erkenning, zonder dat je je hoeft te verdedigen`, tekst: `Hier is jouw verdriet het uitgangspunt. Je hoeft niet uit te leggen waarom dit zo groot is.` },
      { kop: `Een verhaal over je dier om te bewaren`, tekst: `Alles wat je schrijft en deelt staat in Mijn plek. Na acht weken heb je zo een verhaal over je dier dat van jou blijft, en dat je kunt teruglezen wanneer je wilt.` },
    ];
    log.push("ditkrijgje bijgewerkt (intro + 4 kaarten)");

    // ── offer ──
    const offer = byType("offer");
    offer.bullets = [
      `28 berichten in acht weken, elk met een vraag of opdracht`,
      `Een vaste opbouw, in je eigen tempo`,
      `Benji erbij, dag en nacht`,
      `Alles wat je schreef blijft van jou, ook na de acht weken`,
    ];
    offer.micro = `Je eerste bericht krijg je direct. Niet tevreden binnen 7 dagen? Dan krijg je je geld terug, ook als je al begonnen bent. Wat je al hebt geschreven, blijft van jou.`;
    log.push("offer bijgewerkt");

    // ── faq: Q5 herschreven, Q6 zonder zelfmoord-zin ──
    const faq = byType("faq");
    for (const it of faq.items || []) {
      if (/serie mailtjes/i.test(it.vraag || "")) {
        it.antwoord = `Nee. Het is een programma met een vaste opbouw, en dat is bewust. De berichten zijn geschreven vanuit echt verlies en bouwen in acht weken rustig op, zodat je niet elke keer zelf hoeft te bedenken waar je begint. Wat er persoonlijk is, is wat jij ermee doet. En wil je praten over wat een bericht bij je losmaakt, dan reageert Benji op jouw verhaal, dag en nacht.`;
        log.push("faq: 'serie mailtjes' herschreven");
      }
      if (/is dit therapie/i.test(it.vraag || "")) {
        it.antwoord = `Nee. Niet Alleen is een rustige plek om stil te staan bij je verlies, op jouw manier. Het vervangt geen professionele hulp. Merk je dat het verdriet te zwaar wordt, praat dan met je huisarts.`;
        log.push("faq: zelfmoord-zin verwijderd uit 'Is dit therapie?'");
      }
    }

    // ── final ──
    const final = byType("final");
    final.sub = `Je kunt wachten tot het vanzelf zachter wordt. Of je geeft je verdriet de komende acht weken de ruimte die het van niemand anders krijgt.`;
    log.push("final bijgewerkt (subregel)");

    await ctx.db.patch(rec._id, {
      metaDescription: `Acht weken houvast bij het verlies van je huisdier: 28 berichten met een vraag of opdracht, en Benji erbij, dag en nacht. In je eigen tempo.`,
      blocksJson: JSON.stringify(blocks),
      updatedAt: Date.now(),
    });

    return log;
  },
});
