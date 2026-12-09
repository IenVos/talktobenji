import type { GedenkplekData } from "@/components/gedenkplek/GedenkplekView";

// Voorbeeld van een Troostplek voor een dierbare (mens), voor de pagina
// /gedenkplek-voor-een-dierbare. Voorbeeld: Joris (62). Namen bewust anders dan
// in de Storm-demo, zodat de twee voorbeelden niet op elkaar lijken.
const dag = 86400000;

export const demoMens: GedenkplekData = {
  naam: "Joris",
  type: "mens",
  vanaf: "1962",
  tot: "2024",
  herinnering:
    "Tweeënzestig jaar vol leven: handen in de moestuin, de fiets door weer en wind, en zomers met de caravan. Altijd een verhaal, altijd tijd voor een ander. We missen je enorm, maar je zit in alles wat je ons hebt geleerd.",
  fotoUrl: "/gedenkplek-demo/joris-portret.jpg",
  kaarsjesCount: 47,
  kaarsjesNamen: ["Karin", "Rob", "Maud", "Hugo", "Els", "Johan", "Marga", "Kees"],
  berichten: [
    {
      naam: "Karin",
      tekst:
        "Je moestuin stond er nog nooit zo mooi bij. Elke tomaat die rijp wordt, denk ik aan jou. Dag lieve Joris.",
      fotoUrl: "/gedenkplek-demo/joris-moestuin.jpg",
      fotoMaat: "groot",
      aangemaakt: Date.now() - 1 * dag,
    },
    {
      naam: "Rob",
      tekst:
        "De zondagochtendritten op de fiets, jij altijd voorop. Ik trap ze nu voor jou.",
      fotoUrl: "/gedenkplek-demo/joris-fiets.jpg",
      fotoMaat: "normaal",
      aangemaakt: Date.now() - 2 * dag,
    },
    {
      naam: "Maud",
      tekst:
        "Opa, jij leerde me schaken en onkruid wieden, allebei met evenveel geduld. Ik mis onze middagen in de tuin. 🤍",
      aangemaakt: Date.now() - 3 * dag,
    },
    {
      naam: "Hugo",
      tekst:
        "Wat een warme, nuchtere man. Altijd een praatje, altijd een helpende hand. De buurt is leger zonder hem.",
      aangemaakt: Date.now() - 4 * dag,
    },
    {
      naam: "Els",
      tekst:
        "Onze kampeerzomers, jij met je strohoed voor de caravan en de koffie erbij. Die rust vergeet ik nooit.",
      fotoUrl: "/gedenkplek-demo/joris-camping.jpg",
      fotoMaat: "normaal",
      aangemaakt: Date.now() - 6 * dag,
    },
    {
      naam: "Johan",
      tekst:
        "Je stem aan de telefoon, elke zondagavond. Ik mis dat geluid meer dan ik kan zeggen.",
      aangemaakt: Date.now() - 9 * dag,
    },
    {
      naam: "Marga",
      tekst:
        "Een kop koffie bij het raam, even stil samen. Dat waren de mooiste momenten.",
      fotoUrl: "/gedenkplek-demo/joris-thuis.jpg",
      fotoMaat: "klein",
      aangemaakt: Date.now() - 13 * dag,
    },
    {
      naam: "Nienke",
      tekst:
        "Je stem in de gang,\njouw jas aan de kapstok,\nje bent hier niet meer,\nen toch, elk uur.",
      aangemaakt: Date.now() - 18 * dag,
    },
    {
      naam: "Kees",
      tekst:
        "Een leven lang zorgen voor anderen, altijd met een glimlach. Dag Joris, je blijft bij ons.",
      aangemaakt: Date.now() - 25 * dag,
    },
  ],
};
