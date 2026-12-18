"use client";

// Het hoofdmenu is verplaatst naar het gedeelde component components/SiteHeader.
// Deze wrapper blijft bestaan zodat bestaande imports van SiteHeaderConcept
// (homepage, talk-to-people, LP-home-weergave) automatisch het nieuwe menu tonen.
export { SiteHeader as SiteHeaderConcept } from "@/components/SiteHeader";
