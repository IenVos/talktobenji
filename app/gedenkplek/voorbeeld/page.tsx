import type { Metadata } from "next";
import { GedenkplekView, type GedenkplekData } from "@/components/gedenkplek/GedenkplekView";

// Alleen een ontwerp-voorbeeld om de telefoonweergave te beoordelen. Niet in Google.
export const metadata: Metadata = {
  title: "Voorbeeld gedenkplek",
  robots: { index: false, follow: false },
};

const demo: GedenkplekData = {
  naam: "Loeka",
  type: "huisdier",
  vanaf: "2015",
  tot: "2024",
  herinnering:
    "Negen jaar lang de liefste schaduw achter me aan. Altijd vrolijk bij de deur, altijd een kop op mijn knie als het even niet ging. Je was er gewoon, elke dag. Dankjewel voor alles, lieve Loeka.",
  fotoUrl: "/gedenkplek-demo/loeka.png",
  kaarsjesCount: 23,
  kaarsjesNamen: ["Anna", "Tom", "Mees", "Oma", "Sanne", "Daan"],
  berichten: [
    {
      naam: "Sanne",
      tekst:
        "Wat een lief beest was ze. Ik denk nog vaak aan onze wandelingen samen door het park. Sterkte lieverd.",
      aangemaakt: Date.now() - 2 * 86400000,
    },
    {
      naam: "Tom",
      tekst: "Loeka begroette iedereen alsof je haar beste vriend was. Mooi dat er een plekje voor haar is.",
      aangemaakt: Date.now() - 6 * 86400000,
    },
    {
      naam: "Mees",
      tekst: "Die laatste winter samen bij het huisje. Ze vond de sneeuw maar niks, maar bleef toch dapper naast me lopen. Dag lieve Loeka.",
      fotoUrl: "/gedenkplek-demo/herinnering.png",
      aangemaakt: Date.now() - 9 * 86400000,
    },
    {
      naam: "Oma",
      tekst: "Mijn trouwe maatje op het terras. Ik mis je, lieve hond.",
      aangemaakt: Date.now() - 20 * 86400000,
    },
  ],
};

export default function VoorbeeldPage() {
  return <GedenkplekView data={demo} />;
}
