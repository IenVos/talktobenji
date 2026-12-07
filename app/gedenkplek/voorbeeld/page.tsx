import type { Metadata } from "next";
import { GedenkplekView } from "@/components/gedenkplek/GedenkplekView";
import { demoStorm } from "@/components/gedenkplek/demoStorm";

// Volledig ingevuld voorbeeld van een Troostplek, zodat mensen zien hoe het eruitziet.
// De data staat in components/gedenkplek/demoStorm.ts (gedeeld met /gedenkplek). Niet in Google.
export const metadata: Metadata = {
  title: "Voorbeeld Troostplek",
  robots: { index: false, follow: false },
};

export default function VoorbeeldPage() {
  return <GedenkplekView data={demoStorm} />;
}
