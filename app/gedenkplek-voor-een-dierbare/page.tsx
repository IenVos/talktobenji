import type { Metadata } from "next";
import { MaakGedenkplek } from "@/components/gedenkplek/MaakGedenkplek";
import { demoMens } from "@/components/gedenkplek/demoMens";

// Instap-pagina voor een dierbare (mens). Te linken vanuit rouw-content over mensen.
// Voorbeeld: Riet. Gedeelde logica in MaakGedenkplek.
export const metadata: Metadata = {
  title: "Een Troostplek voor een dierbare maken",
  description:
    "Maak een warme online gedenkplek voor iemand die je verloor. Samen met familie en vrienden herinneringen en lieve woorden bewaren. Aanmaken en bekijken is gratis.",
  alternates: { canonical: "https://www.talktobenji.com/gedenkplek-voor-een-dierbare" },
  openGraph: {
    title: "Een Troostplek voor een dierbare maken",
    description:
      "Een warme online gedenkplek om samen herinneringen aan een dierbare te bewaren.",
    url: "https://www.talktobenji.com/gedenkplek-voor-een-dierbare",
    type: "website",
  },
};

export default function Page() {
  return <MaakGedenkplek demo={demoMens} />;
}
