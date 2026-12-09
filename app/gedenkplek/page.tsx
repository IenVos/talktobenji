import { MaakGedenkplek } from "@/components/gedenkplek/MaakGedenkplek";
import { demoStorm } from "@/components/gedenkplek/demoStorm";

// Instap-pagina voor een huisdier (voorbeeld: Storm). De mens-variant staat op
// /gedenkplek-voor-een-dierbare; de gedeelde logica zit in MaakGedenkplek.
export default function Page() {
  return <MaakGedenkplek demo={demoStorm} />;
}
