import type { GedenkplekData } from "@/components/gedenkplek/GedenkplekView";

// Voorbeeld van een Troostplek voor een dierbare (mens), voor de pagina
// /gedenkplek-voor-een-dierbare. Bewust zonder gezichtsfoto's: de plek leunt op
// warme herinneringen en toont een nette letter-initiaal in plaats van een foto.
// Zo blijft het respectvol en oogt het niet als een nep-portret van een echt persoon.
const dag = 86400000;

export const demoMens: GedenkplekData = {
  naam: "Wim",
  type: "mens",
  vanaf: "1945",
  tot: "2024",
  herinnering:
    "Negenenzeventig jaar vol warmte, verhalen in de schuur en een deur die altijd openstond. Pap, opa en vriend voor iedereen die hem kende. We missen je stem in huis, maar we dragen je overal met ons mee.",
  kaarsjesCount: 52,
  kaarsjesNamen: ["Anja", "Peter", "Sanne", "Tom", "Els", "Johan", "Marga", "Kees"],
  berichten: [
    {
      naam: "Anja",
      tekst:
        "Je handen die altijd bezig waren, in de schuur, in de tuin, met een kop koffie voor wie langskwam. Ik hoor je nog roepen vanuit de werkplaats. Dag lieve pap.",
      aangemaakt: Date.now() - 1 * dag,
    },
    {
      naam: "Peter",
      tekst:
        "Zondag zonder jouw verhalen voelt zo stil. Bedankt voor alle jaren waarin je er gewoon altijd was.",
      aangemaakt: Date.now() - 2 * dag,
    },
    {
      naam: "Sanne",
      tekst:
        "Opa, jij leerde me schaken aan de keukentafel. Dat bord pak ik nu vaker, voor jou. 🤍",
      aangemaakt: Date.now() - 3 * dag,
    },
    {
      naam: "Tom",
      tekst:
        "Wat een lieve, wijze man. Ik denk nog vaak aan onze gesprekken op het bankje in de tuin.",
      aangemaakt: Date.now() - 4 * dag,
    },
    {
      naam: "Els",
      tekst:
        "Wim stond altijd klaar, met raad en een warm woord. De straat is leger zonder hem.",
      aangemaakt: Date.now() - 6 * dag,
    },
    {
      naam: "Johan",
      tekst:
        "Je stem aan de telefoon, elke zondagavond. Ik mis dat geluid meer dan ik kan zeggen.",
      aangemaakt: Date.now() - 9 * dag,
    },
    {
      naam: "Marieke",
      tekst:
        "Je stem in de gang,\njouw jas aan de kapstok,\nje bent hier niet meer,\nen toch, elk uur.",
      aangemaakt: Date.now() - 13 * dag,
    },
    {
      naam: "Marga",
      tekst:
        "Voor alles wat je gaf, en de rust die je uitstraalde. Rust nu zelf maar zacht, lieve Wim.",
      aangemaakt: Date.now() - 18 * dag,
    },
    {
      naam: "Kees",
      tekst:
        "Een leven lang zorgen voor anderen, altijd met een glimlach. Dag Wim, je blijft bij ons.",
      aangemaakt: Date.now() - 25 * dag,
    },
  ],
};
