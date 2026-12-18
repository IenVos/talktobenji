"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { ErvaringenTrigger } from "./ErvaringenPopup";

/* ------------------------------------------------------------------ */
/* Menu-structuur — labels, beschrijvingen en links exact per opdracht. */
/* ------------------------------------------------------------------ */

type SimpleItem = { label: string; href: string };
type RichItem = { label: string; href: string; beschrijving?: string };

const VOOR_JOU_KOP = "Wat draag jij met je mee?";

const VOOR_JOU: SimpleItem[] = [
  { label: "Ik mis iemand", href: "/lp/verlies-persoon" },
  { label: "Ik verloor mijn dier", href: "/lp/verlies-huisdier" },
  { label: "Mijn relatie is voorbij", href: "/lp/relatie-voorbij" },
  { label: "Ik voel me eenzaam", href: "/lp/ik-voel-me-eenzaam" },
  { label: "Ongewenst kinderloos", href: "/lp/ongewenst-kinderloos" },
  // — scheidingslijn —
  { label: "Ik wil er zijn voor iemand anders", href: "/lp/er-zijn" },
];
// Index waarvóór de scheidingslijn komt in "Voor jou".
const VOOR_JOU_DIVIDER_BEFORE = 5;

const WAT_PAST: RichItem[] = [
  { label: "Praten met Benji", beschrijving: "Dag en nacht, je eerste gesprekken zijn gratis", href: "/benji" },
  { label: "Niet Alleen", beschrijving: "Acht weken in je eigen tempo, met Benji naast je", href: "/lp/niet-alleen-kiezen" },
  { label: "Zij aan Zij", beschrijving: "Acht weken samen met Ien", href: "/lp/zij-aan-zij-verliestype" },
  { label: "Troostplek", beschrijving: "Een warme plek online om te herinneren", href: "/gedenkplek" },
  { label: "Lotgenoten en groepen", beschrijving: "Mensen die begrijpen wat je doormaakt", href: "/talk-to-people" },
  // — scheidingslijn —
  { label: "Alles naast elkaar →", href: "/lp/wat-past-bij-jou" },
];
const WAT_PAST_DIVIDER_BEFORE = 5;

const OVER: SimpleItem[] = [
  { label: "Waarom Benji", href: "/waarom-benji" },
  { label: "Over Ien", href: "/over-ien" },
  // "Ervaringen" is geen link maar opent de ervaringen-popup (zie render).
  { label: "Contact", href: "/contact" },
];

const CTA_HREF = "/benji";
const CTA_LABEL = "Praat met Benji";

/* ------------------------------------------------------------------ */

function ChevronDown({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

type DropdownKey = "voor" | "wat" | "over";

export function SiteHeader() {
  const pathname = usePathname() || "/";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopOpen, setDesktopOpen] = useState<DropdownKey | null>(null);
  const [mobileSection, setMobileSection] = useState<DropdownKey | null>(null);
  const navRef = useRef<HTMLElement>(null);

  // Actieve stijl: hoort het huidige pad bij een menu-onderdeel?
  const inGroup = (hrefs: string[]) => hrefs.some((h) => pathname === h || pathname.startsWith(h + "/"));
  const voorActief = inGroup(VOOR_JOU.map((i) => i.href));
  const watActief = inGroup(WAT_PAST.map((i) => i.href));
  const blogActief = pathname === "/blog" || pathname.startsWith("/blog/");
  const overActief = inGroup(OVER.map((i) => i.href));

  // Sluit desktop-dropdowns bij klik buiten de nav en bij Escape.
  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setDesktopOpen(null);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { setDesktopOpen(null); setMobileOpen(false); }
    }
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const toggleDesktop = (k: DropdownKey) => setDesktopOpen((cur) => (cur === k ? null : k));

  const navBtn = (actief: boolean) =>
    `flex items-center gap-1 text-sm transition-colors ${actief ? "text-white" : "text-primary-300 hover:text-white"}`;
  // Buitenste wrapper = transparant bruggetje (pt-2) zodat de muis van knop naar
  // paneel kan bewegen zonder dat de dropdown sluit (het is een kind-element, dus
  // hover telt mee). De binnenste div is de zichtbare kaart met de 8px-ruimte eronder.
  const panelWrap = "absolute top-full left-0 pt-2";
  const panelCard = "bg-primary-800 rounded-xl shadow-xl border border-primary-700 overflow-hidden py-1";
  const itemCls = "block px-4 py-2.5 text-sm text-primary-200 hover:text-white hover:bg-primary-700 transition-colors";

  const closeAll = () => { setDesktopOpen(null); setMobileOpen(false); setMobileSection(null); };

  return (
    <header className="sticky top-0 z-50 bg-primary-900 border-b border-primary-800">
      <div className="max-w-5xl mx-auto px-5 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 flex-shrink-0" onClick={closeAll} aria-label="Talk To Benji, naar home">
          <Image src="/images/benji-logo-2.png" alt="" width={32} height={32} className="rounded-lg" />
          <span className="font-semibold text-white text-sm tracking-tight">Talk To Benji</span>
        </Link>

        {/* Desktop nav */}
        <nav ref={navRef} className="hidden md:flex items-center gap-7" aria-label="Hoofdmenu">
          {/* Voor jou */}
          <div className="relative" onMouseEnter={() => setDesktopOpen("voor")} onMouseLeave={() => setDesktopOpen((c) => (c === "voor" ? null : c))}>
            <button type="button" onClick={() => toggleDesktop("voor")} aria-haspopup="true" aria-expanded={desktopOpen === "voor"} className={navBtn(voorActief)}>
              Voor jou
              <span className={`transition-transform ${desktopOpen === "voor" ? "rotate-180" : ""}`}><ChevronDown /></span>
            </button>
            {desktopOpen === "voor" && (
              <div className={panelWrap}>
                <div className={`${panelCard} w-64`} role="menu">
                  <div className="px-4 pt-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-primary-400">{VOOR_JOU_KOP}</div>
                  {VOOR_JOU.map((item, i) => (
                    <div key={item.href}>
                      {i === VOOR_JOU_DIVIDER_BEFORE && <div className="my-1 mx-4 border-t border-primary-700" aria-hidden />}
                      <Link href={item.href} role="menuitem" onClick={closeAll} className={itemCls}>{item.label}</Link>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Wat past bij jou */}
          <div className="relative" onMouseEnter={() => setDesktopOpen("wat")} onMouseLeave={() => setDesktopOpen((c) => (c === "wat" ? null : c))}>
            <button type="button" onClick={() => toggleDesktop("wat")} aria-haspopup="true" aria-expanded={desktopOpen === "wat"} className={navBtn(watActief)}>
              Wat past bij jou
              <span className={`transition-transform ${desktopOpen === "wat" ? "rotate-180" : ""}`}><ChevronDown /></span>
            </button>
            {desktopOpen === "wat" && (
              <div className={panelWrap}>
                <div className={`${panelCard} w-80`} role="menu">
                  {WAT_PAST.map((item, i) => (
                    <div key={item.href}>
                      {i === WAT_PAST_DIVIDER_BEFORE && <div className="my-1 mx-4 border-t border-primary-700" aria-hidden />}
                      <Link href={item.href} role="menuitem" onClick={closeAll} className="block px-4 py-2.5 hover:bg-primary-700 transition-colors group">
                        <span className="block text-sm font-medium text-white">{item.label}</span>
                        {item.beschrijving && <span className="block text-xs text-primary-400 mt-0.5">{item.beschrijving}</span>}
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Blog */}
          <Link href="/blog" className={navBtn(blogActief)}>Blog</Link>

          {/* Over */}
          <div className="relative" onMouseEnter={() => setDesktopOpen("over")} onMouseLeave={() => setDesktopOpen((c) => (c === "over" ? null : c))}>
            <button type="button" onClick={() => toggleDesktop("over")} aria-haspopup="true" aria-expanded={desktopOpen === "over"} className={navBtn(overActief)}>
              Over
              <span className={`transition-transform ${desktopOpen === "over" ? "rotate-180" : ""}`}><ChevronDown /></span>
            </button>
            {desktopOpen === "over" && (
              <div className={panelWrap}>
                <div className={`${panelCard} w-44`} role="menu">
                  <Link href="/waarom-benji" role="menuitem" onClick={closeAll} className={itemCls}>Waarom Benji</Link>
                  <Link href="/over-ien" role="menuitem" onClick={closeAll} className={itemCls}>Over Ien</Link>
                  <ErvaringenTrigger className={`${itemCls} w-full text-left`}>Ervaringen</ErvaringenTrigger>
                  <Link href="/contact" role="menuitem" onClick={closeAll} className={itemCls}>Contact</Link>
                </div>
              </div>
            )}
          </div>
        </nav>

        {/* Rechts: Inloggen + CTA (desktop) */}
        <div className="hidden md:flex items-center gap-5 flex-shrink-0">
          <Link href="/inloggen" className={`text-sm transition-colors ${pathname === "/inloggen" ? "text-white" : "text-primary-300 hover:text-white"}`}>Inloggen</Link>
          <Link href={CTA_HREF} className="inline-flex items-center px-4 py-2 rounded-xl bg-[#F0B429] text-primary-900 text-sm font-semibold hover:brightness-95 transition-all">{CTA_LABEL}</Link>
        </div>

        {/* Mobiel: compacte CTA + menu-icoon */}
        <div className="flex md:hidden items-center gap-2 flex-shrink-0">
          <Link href={CTA_HREF} onClick={closeAll} className="inline-flex items-center px-3 py-1.5 rounded-lg bg-[#F0B429] text-primary-900 text-xs font-semibold hover:brightness-95 transition-all">{CTA_LABEL}</Link>
          <button type="button" onClick={() => setMobileOpen((v) => !v)} aria-label={mobileOpen ? "Menu sluiten" : "Menu openen"} aria-expanded={mobileOpen} className="p-2 rounded-lg text-primary-200 hover:text-white transition-colors">
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobiel paneel — accordeon, standaard dicht */}
      {mobileOpen && (
        <div className="md:hidden bg-primary-900 border-t border-primary-800 px-5 py-4 space-y-1" aria-label="Hoofdmenu">
          {/* Voor jou */}
          <div>
            <button type="button" onClick={() => setMobileSection((c) => (c === "voor" ? null : "voor"))} aria-expanded={mobileSection === "voor"} className={`${navBtn(voorActief)} w-full justify-between py-2.5`}>
              <span>Voor jou</span>
              <span className={`transition-transform ${mobileSection === "voor" ? "rotate-180" : ""}`}><ChevronDown /></span>
            </button>
            {mobileSection === "voor" && (
              <div className="ml-3 mt-0.5 border-l border-primary-700 pl-3">
                <div className="py-1.5 text-[11px] font-semibold uppercase tracking-wide text-primary-400">{VOOR_JOU_KOP}</div>
                {VOOR_JOU.map((item, i) => (
                  <div key={item.href}>
                    {i === VOOR_JOU_DIVIDER_BEFORE && <div className="my-1.5 border-t border-primary-700" aria-hidden />}
                    <Link href={item.href} onClick={closeAll} className="block text-sm text-primary-200 hover:text-white py-2 transition-colors">{item.label}</Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Wat past bij jou */}
          <div>
            <button type="button" onClick={() => setMobileSection((c) => (c === "wat" ? null : "wat"))} aria-expanded={mobileSection === "wat"} className={`${navBtn(watActief)} w-full justify-between py-2.5`}>
              <span>Wat past bij jou</span>
              <span className={`transition-transform ${mobileSection === "wat" ? "rotate-180" : ""}`}><ChevronDown /></span>
            </button>
            {mobileSection === "wat" && (
              <div className="ml-3 mt-0.5 border-l border-primary-700 pl-3">
                {WAT_PAST.map((item, i) => (
                  <div key={item.href}>
                    {i === WAT_PAST_DIVIDER_BEFORE && <div className="my-1.5 border-t border-primary-700" aria-hidden />}
                    <Link href={item.href} onClick={closeAll} className="block py-2">
                      <span className="block text-sm font-medium text-white">{item.label}</span>
                      {item.beschrijving && <span className="block text-xs text-primary-400 mt-0.5">{item.beschrijving}</span>}
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Blog */}
          <Link href="/blog" onClick={closeAll} className={`${navBtn(blogActief)} py-2.5`}>Blog</Link>

          {/* Over */}
          <div>
            <button type="button" onClick={() => setMobileSection((c) => (c === "over" ? null : "over"))} aria-expanded={mobileSection === "over"} className={`${navBtn(overActief)} w-full justify-between py-2.5`}>
              <span>Over</span>
              <span className={`transition-transform ${mobileSection === "over" ? "rotate-180" : ""}`}><ChevronDown /></span>
            </button>
            {mobileSection === "over" && (
              <div className="ml-3 mt-0.5 border-l border-primary-700 pl-3">
                <Link href="/waarom-benji" onClick={closeAll} className="block text-sm text-primary-200 hover:text-white py-2 transition-colors">Waarom Benji</Link>
                <Link href="/over-ien" onClick={closeAll} className="block text-sm text-primary-200 hover:text-white py-2 transition-colors">Over Ien</Link>
                <ErvaringenTrigger className="block w-full text-left text-sm text-primary-200 hover:text-white py-2 transition-colors">Ervaringen</ErvaringenTrigger>
                <Link href="/contact" onClick={closeAll} className="block text-sm text-primary-200 hover:text-white py-2 transition-colors">Contact</Link>
              </div>
            )}
          </div>

          {/* Inloggen */}
          <Link href="/inloggen" onClick={closeAll} className={`${navBtn(pathname === "/inloggen")} py-2.5`}>Inloggen</Link>
        </div>
      )}
    </header>
  );
}
