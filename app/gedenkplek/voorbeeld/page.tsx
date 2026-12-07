import type { Metadata } from "next";
import { GedenkplekView, type GedenkplekData } from "@/components/gedenkplek/GedenkplekView";

// Volledig ingevuld voorbeeld van een Troostplek, zodat mensen zien hoe het eruitziet.
// Niet in Google.
export const metadata: Metadata = {
  title: "Voorbeeld Troostplek",
  robots: { index: false, follow: false },
};

const dag = 86400000;

const demo: GedenkplekData = {
  naam: "Storm",
  type: "huisdier",
  vanaf: "2006",
  tot: "2021",
  herinnering:
    "Vijftien jaar lang mijn trouwe maatje. Altijd vrolijk bij de deur, altijd een kop op mijn knie als het even niet ging. Van de sneeuw werd hij gek en in de tuin hield hij alles in de gaten. Dankjewel voor al die mooie jaren, lieve Storm.",
  fotoUrl: "/gedenkplek-demo/storm-portret.jpg",
  kaarsjesCount: 34,
  kaarsjesNamen: ["Mark", "Sanne", "Mary", "Ivo", "Lisa", "Daan", "Mirjam", "Fleur"],
  berichten: [
    {
      naam: "Mark",
      tekst:
        "Storm en de sneeuw, daar werd hij altijd helemaal gek van. Rennen, rollen en dan met een besneeuwde snuit weer naar binnen. Ik mis die blije kop.",
      fotoUrl: "/gedenkplek-demo/storm-sneeuw.jpg",
      fotoMaat: "groot",
      aangemaakt: Date.now() - 1 * dag,
    },
    {
      naam: "Sanne",
      tekst:
        "Wat een lieve, zachte hond was Storm. Ik denk nog vaak aan hem. Sterkte met het missen.",
      aangemaakt: Date.now() - 2 * dag,
    },
    {
      naam: "Mary",
      tekst:
        "Zijn vaste plekje op de bank, lekker opgekruld. Als ik binnenkwam lag hij daar al op me te wachten.",
      fotoUrl: "/gedenkplek-demo/storm-bank.jpg",
      fotoMaat: "normaal",
      aangemaakt: Date.now() - 3 * dag,
    },
    {
      naam: "Ivo",
      tekst:
        "Onze wandeling door het bos, allebei met ons hesje aan. Hij liep altijd trouw naast me, nooit een stap te ver.",
      fotoUrl: "/gedenkplek-demo/storm-bos.jpg",
      fotoMaat: "normaal",
      aangemaakt: Date.now() - 5 * dag,
    },
    {
      naam: "Daan",
      tekst: "Storm en Noor samen in het zonnetje bij het raam. Twee echte maatjes.",
      fotoUrl: "/gedenkplek-demo/storm-raam.jpg",
      fotoMaat: "klein",
      aangemaakt: Date.now() - 7 * dag,
    },
    {
      naam: "Lisa",
      tekst: "Vijftien jaar trouw aan je zij. Dag lieve Storm.",
      aangemaakt: Date.now() - 9 * dag,
    },
    {
      naam: "Louise",
      tekst:
        "Altijd in de tuin als er gewerkt werd, keurig toezicht houdend vanaf de rand van het perkje. Ik zie hem zo weer zitten.",
      fotoUrl: "/gedenkplek-demo/storm-tuin.jpg",
      fotoMaat: "lang",
      aangemaakt: Date.now() - 12 * dag,
    },
    {
      naam: "Mirjam",
      tekst: "Even samen door de rozen. Wat was hij toch een knuffel.",
      fotoUrl: "/gedenkplek-demo/storm-rozen.jpg",
      fotoMaat: "groot",
      aangemaakt: Date.now() - 16 * dag,
    },
    {
      naam: "Herman",
      tekst: "Op avontuur in het hoge gras. Niks was hem te gek.",
      fotoUrl: "/gedenkplek-demo/storm-gras.jpg",
      fotoMaat: "klein",
      aangemaakt: Date.now() - 21 * dag,
    },
    {
      naam: "Fleur",
      tekst: "Stiekem bij de rode bessen, samen met Noor. Betrapt.",
      fotoUrl: "/gedenkplek-demo/storm-bessen.jpg",
      fotoMaat: "lang",
      aangemaakt: Date.now() - 28 * dag,
    },
  ],
};

export default function VoorbeeldPage() {
  return <GedenkplekView data={demo} />;
}
