"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import { useAdminQuery, useAdminMutation } from "../AdminAuthContext";
import { api } from "@/convex/_generated/api";
import {
  BarChart3,
  Mail,
  Images,
  Users,
  Eye,
  TrendingUp,
  Euro,
  Smartphone,
  Monitor,
  Tablet,
  Calendar,
  Trash2,
  Shield,
  Plus,
  X,
  PencilLine,
  CalendarCheck,
  Target,
  Gem,
  Heart,
  Leaf,
  ArrowRight,
  ChevronDown,
  Palette,
  ShoppingCart,
  Megaphone,
  Filter,
  type LucideIcon,
} from "lucide-react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type LineData = { date: string; value: number }[];

type LineConfig = {
  data: LineData;
  color: string;
  label: string;
  active: boolean;
};

type DailyView = { date: string; views: number; unique: number };
type DailyConversion = { date: string; freeAccounts: number; paid: number; nietAlleen: number; troostplek: number };
type TopPage = { path: string; count: number };

// ---------------------------------------------------------------------------
// SimpleLine – SVG lijngrafiek zonder externe libraries
// ---------------------------------------------------------------------------

function SimpleLine({
  lines,
  height = 180,
}: {
  lines: LineConfig[];
  height?: number;
}) {
  const WIDTH = 800;
  const PADDING = { top: 16, right: 20, bottom: 40, left: 44 };
  const chartW = WIDTH - PADDING.left - PADDING.right;
  const chartH = height - PADDING.top - PADDING.bottom;

  // Verzamel alle actieve datapunten voor schaling
  const activeLines = lines.filter((l) => l.active && l.data.length > 0);

  if (activeLines.length === 0 || lines.every((l) => l.data.length === 0)) {
    return (
      <div
        className="flex items-center justify-center text-primary-400 text-sm"
        style={{ height }}
      >
        Geen data
      </div>
    );
  }

  // Alle datums uit alle actieve lijnen samenvoegen en dedupliceren
  const allDates = Array.from(
    new Set(activeLines.flatMap((l) => l.data.map((d) => d.date)))
  ).sort();

  const allValues = activeLines.flatMap((l) => l.data.map((d) => d.value));
  const maxVal = Math.max(...allValues, 1);

  // Toon elke N-de label om overloop te voorkomen
  const labelEvery = Math.max(1, Math.ceil(allDates.length / 8));

  function xPos(index: number) {
    if (allDates.length <= 1) return PADDING.left + chartW / 2;
    return PADDING.left + (index / (allDates.length - 1)) * chartW;
  }

  function yPos(value: number) {
    return PADDING.top + chartH - (value / maxVal) * chartH;
  }

  // Gridlijnen
  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((f) => ({
    y: PADDING.top + chartH * (1 - f),
    label: Math.round(maxVal * f),
  }));

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${height}`}
      className="w-full"
      style={{ height }}
      aria-hidden="true"
    >
      {/* Gridlijnen */}
      {gridLines.map(({ y, label }) => (
        <g key={y}>
          <line
            x1={PADDING.left}
            x2={PADDING.left + chartW}
            y1={y}
            y2={y}
            stroke="#e2e8f0"
            strokeWidth={1}
          />
          <text
            x={PADDING.left - 6}
            y={y + 4}
            textAnchor="end"
            fontSize={10}
            fill="#94a3b8"
          >
            {label}
          </text>
        </g>
      ))}

      {/* X-as labels */}
      {allDates.map((date, i) => {
        if (i % labelEvery !== 0) return null;
        const label = date.slice(5); // MM-DD
        return (
          <text
            key={date}
            x={xPos(i)}
            y={PADDING.top + chartH + 16}
            textAnchor="middle"
            fontSize={10}
            fill="#94a3b8"
          >
            {label}
          </text>
        );
      })}

      {/* Lijnen per dataserie */}
      {activeLines.map((line) => {
        // Bouw de punten op basis van gedeelde datumvolgorde
        const dateIndexMap = new Map(allDates.map((d, i) => [d, i]));
        const points = line.data
          .filter((d) => dateIndexMap.has(d.date))
          .map((d) => {
            const idx = dateIndexMap.get(d.date)!;
            return `${xPos(idx)},${yPos(d.value)}`;
          })
          .join(" ");

        if (!points) return null;

        return (
          <g key={line.label}>
            <polyline
              points={points}
              fill="none"
              stroke={line.color}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {/* Punten */}
            {line.data
              .filter((d) => dateIndexMap.has(d.date))
              .map((d) => {
                const idx = dateIndexMap.get(d.date)!;
                return (
                  <circle
                    key={d.date}
                    cx={xPos(idx)}
                    cy={yPos(d.value)}
                    r={3}
                    fill={line.color}
                  />
                );
              })}
          </g>
        );
      })}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Legenda met toggle
// ---------------------------------------------------------------------------

function ChartLegend({
  lines,
  onToggle,
}: {
  lines: LineConfig[];
  onToggle: (label: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-4 mt-2">
      {lines.map((line) => (
        <button
          key={line.label}
          onClick={() => onToggle(line.label)}
          className={`flex items-center gap-1.5 text-xs transition-opacity ${
            line.active ? "opacity-100" : "opacity-40"
          }`}
        >
          <span
            className="inline-block w-3 h-3 rounded-full"
            style={{ backgroundColor: line.color }}
          />
          {line.label}
        </button>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Samenvattingskaart
// ---------------------------------------------------------------------------

function StatCard({
  label,
  value,
  icon: Icon,
  color,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  color: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-primary-200 p-5 flex items-start gap-4">
      <div
        className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{ backgroundColor: color + "22" }}
      >
        <Icon size={20} style={{ color }} />
      </div>
      <div>
        <p className="text-xs text-primary-600 font-medium">{label}</p>
        <p className="text-2xl font-bold text-primary-900 mt-0.5">{value}</p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Hulpfuncties
// ---------------------------------------------------------------------------

function formatDuration(seconds: number): string {
  if (seconds <= 0) return "0 sec";
  const min = Math.floor(seconds / 60);
  const sec = seconds % 60;
  if (min === 0) return `${sec} sec`;
  return `${min} min ${sec} sec`;
}

function sourceColor(source: string): string {
  const map: Record<string, string> = {
    Direct: "#6d84a8", Google: "#e8934a", Facebook: "#9c6da8",
    Instagram: "#e84a8a", Bing: "#4a8ae8", Pinterest: "#e84a4a",
  };
  return map[source] ?? "#94a3b8";
}

// ---------------------------------------------------------------------------
// Tracking toggle (localStorage vlag)
// ---------------------------------------------------------------------------

function TrackingToggle() {
  const [skipping, setSkipping] = useState(() =>
    typeof window !== "undefined" && localStorage.getItem("ttb_skip_tracking") === "1"
  );

  const toggle = () => {
    const next = !skipping;
    if (next) localStorage.setItem("ttb_skip_tracking", "1");
    else localStorage.removeItem("ttb_skip_tracking");
    setSkipping(next);
  };

  return (
    <div className="flex items-center justify-between bg-primary-50 rounded-lg px-3 py-2.5 mb-4">
      <div>
        <p className="text-xs font-medium text-primary-800">Mijn bezoeken overslaan</p>
        <p className="text-[11px] text-primary-500 mt-0.5">
          {skipping ? "Actief op dit apparaat — jouw bezoeken worden niet geteld." : "Niet actief — jouw bezoeken worden meegeteld."}
        </p>
      </div>
      <button
        onClick={toggle}
        className={`relative w-10 h-5 rounded-full transition-colors flex-shrink-0 ${skipping ? "bg-green-500" : "bg-gray-300"}`}
      >
        <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${skipping ? "translate-x-5" : ""}`} />
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Inklapbare IP-lijst
// ---------------------------------------------------------------------------

function IpExclusionList({ myIp, excludedIps, onAdd, onRemove }: {
  myIp: string | null;
  excludedIps: any[];
  onAdd: (ip: string, label?: string) => void;
  onRemove: (id: any) => void;
}) {
  const [open, setOpen] = useState(false);
  const [nieuwIp, setNieuwIp] = useState("");
  // Basale IP-check (IPv4 of IPv6), zodat je niet per ongeluk een typefout uitsluit.
  const ipGeldig = /^(\d{1,3}\.){3}\d{1,3}$/.test(nieuwIp.trim()) || /^[0-9a-fA-F:]+:[0-9a-fA-F:]+$/.test(nieuwIp.trim());
  const voegToe = () => {
    const ip = nieuwIp.trim();
    if (!ipGeldig) return;
    if (excludedIps.some((e) => e.ip === ip)) { setNieuwIp(""); return; }
    onAdd(ip, "Handmatig toegevoegd");
    setNieuwIp("");
  };
  return (
    <div>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 text-xs text-primary-500 hover:text-primary-800 transition-colors"
      >
        <ChevronDown size={13} className={`transition-transform ${open ? "rotate-180" : ""}`} />
        IP-adressen beheren ({excludedIps.length} uitgesloten)
      </button>
      {open && (
        <div className="mt-3 space-y-2">
          {/* Handmatig een IP uitsluiten, bv. een bot/monitor of een eerder eigen IP. */}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={nieuwIp}
              onChange={(e) => setNieuwIp(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") voegToe(); }}
              placeholder="IP-adres handmatig toevoegen"
              className="flex-1 font-mono text-xs rounded-lg border border-primary-200 px-3 py-2 focus:outline-none focus:border-primary-400"
            />
            <button
              onClick={voegToe}
              disabled={!ipGeldig}
              className="flex items-center gap-1 text-xs rounded-lg px-3 py-2 bg-primary-600 text-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-primary-700"
            >
              <Plus size={12} /> Toevoegen
            </button>
          </div>
          {myIp && (
            <div className="flex items-center justify-between bg-primary-50 rounded-lg px-3 py-2 text-xs">
              <span className="text-primary-600">Huidig IP: <span className="font-mono font-semibold text-primary-800">{myIp}</span></span>
              {!excludedIps.some((e) => e.ip === myIp) && (
                <button onClick={() => onAdd(myIp)} className="flex items-center gap-1 text-primary-600 hover:text-primary-900">
                  <Plus size={12} /> Uitsluiten
                </button>
              )}
            </div>
          )}
          {excludedIps.map((entry: any) => (
            <div key={entry._id} className="flex items-center justify-between text-xs bg-primary-50 rounded-lg px-3 py-2">
              <div>
                <span className="font-mono text-primary-800">{entry.ip}</span>
                {entry.label && <span className="text-primary-500 ml-2">({entry.label})</span>}
              </div>
              <button onClick={() => onRemove(entry._id)} className="text-red-400 hover:text-red-600">
                <X size={14} />
              </button>
            </div>
          ))}
          {excludedIps.length === 0 && <p className="text-xs text-primary-400">Nog geen IPs uitgesloten.</p>}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Alle pagina's met uitklap
// ---------------------------------------------------------------------------

function AllPagesList({ pages, maxCount }: { pages: TopPage[]; maxCount: number }) {
  const [expanded, setExpanded] = useState(false);
  const LIMIT = 10;
  const visible = expanded ? pages : pages.slice(0, LIMIT);
  return (
    <div className="space-y-2">
      {visible.map(({ path, count }) => (
        <div key={path}>
          <div className="flex items-center justify-between text-xs mb-0.5">
            <span className="text-primary-700 truncate max-w-[70%]">{path}</span>
            <span className="text-primary-500 font-medium">{count}</span>
          </div>
          <div className="h-2 bg-primary-50 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{ width: `${Math.round((count / maxCount) * 100)}%`, backgroundColor: "rgba(109,132,168,0.7)" }}
            />
          </div>
        </div>
      ))}
      {pages.length > LIMIT && (
        <button
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1 text-xs text-primary-500 hover:text-primary-800 transition-colors mt-1"
        >
          <ChevronDown size={13} className={`transition-transform ${expanded ? "rotate-180" : ""}`} />
          {expanded ? "Minder tonen" : `Toon alle ${pages.length} pagina's`}
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Groene "nieuwe leads"-balk met uitklapbare lijst (e-mail + tijd) en weektotaal.
// Gebruikt voor zowel inschrijvingen als Houvast-aanvragen.
// ---------------------------------------------------------------------------

function RecentLeadsBanner({
  icon: Icon,
  title,
  leads,
  periodeTotal,
}: {
  icon: LucideIcon;
  title: string;
  leads: { createdAt: number; name: string | null; email: string }[];
  periodeTotal: number;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-3 text-left"
      >
        <Icon size={18} className="text-green-600 flex-shrink-0" />
        <span className="text-sm font-semibold text-green-800 flex-1 min-w-0">{title}</span>
        <span className="text-xs text-green-500 flex-shrink-0">{periodeTotal} in periode</span>
        <ChevronDown
          size={15}
          className={`text-green-500 flex-shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && leads.length > 0 && (
        <ul className="mt-2 pt-2 border-t border-green-200 space-y-1">
          {leads.map((p, i) => (
            <li key={i} className="flex items-center justify-between gap-3 text-xs">
              <span className="text-green-700 truncate">{p.email}</span>
              <span className="text-green-400 flex-shrink-0">
                {new Date(p.createdAt).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// "Totale lijst"-balk: alle leads die er nu in zitten, over alle bronnen heen
// ontdubbeld, met afmeldingen. Los van de periode: dit is de huidige stand.
// ---------------------------------------------------------------------------

function TotaleLijstBanner({
  data,
}: {
  data: {
    mailbaar: number;
    segmenten: { naam: string; aantal: number }[];
    evergreenSplit: { ml: number; ehDoorlopers: number; overig: number };
    groei: { ads: number; website: number; onbekend: number; totaal: number };
  };
}) {
  const [open, setOpen] = useState(false);
  const nl = (n: number) => n.toLocaleString("nl-NL");
  const g = data.groei;
  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
      <button type="button" onClick={() => setOpen((v) => !v)} className="w-full flex items-center gap-3 text-left">
        <Mail size={18} className="text-slate-500 flex-shrink-0" />
        <span className="text-sm font-semibold text-slate-800 flex-1 min-w-0">
          {nl(data.mailbaar)} leads op je lijst
        </span>
        {g.totaal > 0 && (
          <span className="text-xs font-medium text-green-600 flex-shrink-0">
            +{nl(g.totaal)} in periode
          </span>
        )}
        <ChevronDown size={15} className={`text-slate-400 flex-shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="mt-2 pt-2 border-t border-slate-200 space-y-2">
          {/* Groei via ads/website in de gekozen periode */}
          <div>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1">Groei in periode</p>
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="text-slate-600">Via ads</span>
              <span className="text-slate-800 font-medium tabular-nums">+{nl(g.ads)}</span>
            </div>
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="text-slate-600">Via website / direct</span>
              <span className="text-slate-800 font-medium tabular-nums">+{nl(g.website)}</span>
            </div>
            {g.onbekend > 0 && (
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-slate-400">Herkomst onbekend</span>
                <span className="text-slate-500 font-medium tabular-nums">+{nl(g.onbekend)}</span>
              </div>
            )}
          </div>
          {/* Huidige samenstelling van de lijst */}
          <div className="pt-2 border-t border-slate-100">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1">Op de lijst nu</p>
            {data.segmenten.map((s, i) => (
              <div key={i} className="flex items-center justify-between gap-3 text-xs">
                <span className="text-slate-600">{s.naam}</span>
                <span className="text-slate-800 font-medium tabular-nums">{nl(s.aantal)}</span>
              </div>
            ))}
            <p className="text-[11px] text-slate-400 leading-relaxed mt-1">
              Bronnen overlappen; {nl(data.mailbaar)} is de ontdubbelde unie.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Hoofd analytics dashboard
// ---------------------------------------------------------------------------

// Inklap-stand van een sectie die bewaard blijft tussen bezoeken (localStorage).
function usePersistentToggle(key: string, initial: boolean) {
  const storageKey = `ttb_analytics_${key}`;
  const [value, setValue] = useState(initial);
  const loaded = useRef(false);
  useEffect(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored !== null) setValue(stored === "1");
    } catch {
      // localStorage niet beschikbaar — gebruik de standaardwaarde
    }
    loaded.current = true;
  }, [storageKey]);
  useEffect(() => {
    if (!loaded.current) return;
    try {
      localStorage.setItem(storageKey, value ? "1" : "0");
    } catch {
      // negeren
    }
  }, [storageKey, value]);
  return [value, setValue] as const;
}

export default function AdminAnalytics() {
  const [preset, setPreset] = useState("laatste30");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [showList, setShowList] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // `divider: true` start een nieuwe visuele groep (lijntje erboven).
  const PRESETS = [
    { key: "vandaag", label: "Vandaag" },
    { key: "gisteren", label: "Gisteren" },
    { key: "week", label: "Week tot nu toe" },
    { key: "maand", label: "Maand tot nu toe" },
    { key: "laatste7", label: "Laatste 7 dagen", divider: true },
    { key: "laatste30", label: "Laatste 30 dagen" },
    { key: "vorigeMaand", label: "Vorige maand" },
    { key: "jaar", label: "Jaar tot nu toe", divider: true },
    { key: "laatste14", label: "Laatste 14 dagen" },
    { key: "laatste28", label: "Laatste 28 dagen" },
    { key: "laatste90", label: "Laatste 90 dagen" },
    { key: "custom", label: "Aangepast bereik", divider: true },
  ];

  // Onthoud het laatst toegepaste bereik. Zo blijft bij "Aangepast bereik" de
  // bestaande data staan zolang nog niet beide datums zijn ingevuld — de pagina
  // herlaadt en verspringt dan niet terwijl je nog typt.
  const lastRangeRef = useRef<{ from: number; to: number } | null>(null);

  const { from, to } = useMemo(() => {
    const remember = (r: { from: number; to: number }) => {
      lastRangeRef.current = r;
      return r;
    };
    if (preset === "custom") {
      if (customFrom && customTo) {
        return remember({
          from: new Date(customFrom).getTime(),
          to: new Date(customTo + "T23:59:59").getTime(),
        });
      }
      // Aangepast gekozen maar nog onvolledig: hou het vorige bereik vast.
      if (lastRangeRef.current) return lastRangeRef.current;
      // Eerste keer zonder eerder bereik: val terug op laatste 30 dagen.
      const t0 = new Date();
      const d0 = new Date(t0.getFullYear(), t0.getMonth(), t0.getDate());
      return remember({ from: d0.getTime() - 29 * 86_400_000, to: Date.now() });
    }
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (preset === "vandaag") return remember({ from: today.getTime(), to: Date.now() });
    if (preset === "gisteren") {
      // Hele dag gisteren: van 00:00 gisteren t/m 23:59:59.999 gisteren.
      return remember({ from: today.getTime() - 86_400_000, to: today.getTime() - 1 });
    }
    if (preset === "week") {
      const day = today.getDay() === 0 ? 6 : today.getDay() - 1;
      return remember({ from: new Date(today.getTime() - day * 86_400_000).getTime(), to: Date.now() });
    }
    if (preset === "maand") return remember({ from: new Date(now.getFullYear(), now.getMonth(), 1).getTime(), to: Date.now() });
    if (preset === "jaar") return remember({ from: new Date(now.getFullYear(), 0, 1).getTime(), to: Date.now() });
    // "Laatste N dagen" = N hele kalenderdagen incl. vandaag. Beginpunt op
    // dagstart (00:00), zodat het totaal niet minuut-na-minuut zakt doordat
    // het venster vanaf "exact nu" mee opschuift.
    if (preset === "laatste7") return remember({ from: today.getTime() - 6 * 86_400_000, to: Date.now() });
    if (preset === "laatste14") return remember({ from: today.getTime() - 13 * 86_400_000, to: Date.now() });
    if (preset === "laatste28") return remember({ from: today.getTime() - 27 * 86_400_000, to: Date.now() });
    if (preset === "laatste30") return remember({ from: today.getTime() - 29 * 86_400_000, to: Date.now() });
    if (preset === "laatste90") return remember({ from: today.getTime() - 89 * 86_400_000, to: Date.now() });
    if (preset === "vorigeMaand") {
      const first = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const last = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
      return remember({ from: first.getTime(), to: last.getTime() });
    }
    return remember({ from: Date.now() - 30 * 86_400_000, to: Date.now() });
  }, [preset, customFrom, customTo]);

  const stats = useAdminQuery(api.siteAnalytics.getStats, { from, to });
  const adLpStats = useAdminQuery(api.siteAnalytics.getAdLpStats, { from, to });
  const verliesTypeStats = useAdminQuery(api.siteAnalytics.getVerliesTypeStats, { from, to });
  const featureStats = useAdminQuery(api.siteAnalytics.getFeatureStats, { from, to });
  const funnelStats = useAdminQuery(api.siteAnalytics.getFunnelStats, { from, to });
  const botStats = useAdminQuery(api.siteAnalytics.getBotStats, { from, to });
  const ehStats = useAdminQuery(api.siteAnalytics.getEhFunnelStats, { from, to });
  const adsStats = useAdminQuery(api.evenHouvastOpvolg.advertentieOverzicht, { from, to });
  const allGoals = useAdminQuery(api.siteAnalytics.listGoalsWithOwner, {});
  const liveVisitors = useAdminQuery(api.siteAnalytics.getLiveVisitors, {});
  const recentRegs = useAdminQuery(api.siteAnalytics.getRecentRegistrations, { from, to });
  const recentHouvast = useAdminQuery(api.siteAnalytics.getRecentHouvasteSignups, { from, to });
  const lijstOverzicht = useAdminQuery(api.siteAnalytics.lijstOverzicht, { from, to });
  const excludedIps = useAdminQuery(api.siteAnalytics.listExcludedIps, {});
  const addExcludedIp = useAdminMutation(api.siteAnalytics.addExcludedIp);
  const removeExcludedIp = useAdminMutation(api.siteAnalytics.removeExcludedIp);
  const excludedEmails = useAdminQuery(api.siteAnalytics.listExcludedEmails, {});
  const addExcludedEmail = useAdminMutation(api.siteAnalytics.addExcludedEmail);
  const removeExcludedEmail = useAdminMutation(api.siteAnalytics.removeExcludedEmail);
  const deleteOldViews = useAdminMutation(api.siteAnalytics.deleteOldViews);

  const [loadTimeout, setLoadTimeout] = useState(false);
  const [myIp, setMyIp] = useState<string | null>(null);
  const [cleanupMsg, setCleanupMsg] = useState<string | null>(null);
  const [newExcludedEmail, setNewExcludedEmail] = useState("");

  // Inklapbare secties — stand blijft bewaard tussen bezoeken
  const [openBezoeken, setOpenBezoeken] = usePersistentToggle("bezoeken", true);
  const [openConversies, setOpenConversies] = usePersistentToggle("conversies", true);
  const [openApparaten, setOpenApparaten] = usePersistentToggle("apparaten", true);
  const [openAdLp, setOpenAdLp] = usePersistentToggle("adlp", true);
  const [openTopPaginas, setOpenTopPaginas] = usePersistentToggle("toppaginas", true);
  const [openFunnel, setOpenFunnel] = usePersistentToggle("funnel", true);
  const [openVerliesType, setOpenVerliesType] = usePersistentToggle("verliestype", true);
  const [openFeatureGebruik, setOpenFeatureGebruik] = usePersistentToggle("featuregebruik", true);
  const [openDoelen, setOpenDoelen] = usePersistentToggle("doelen", false);
  const [openBeheer, setOpenBeheer] = usePersistentToggle("beheer", true);

  // Welke landingspagina's in de blok-diepte uitgeklapt zijn (standaard ingeklapt).
  const [openLpBlok, setOpenLpBlok] = useState<Set<string>>(new Set());
  const toggleLpBlok = (path: string) =>
    setOpenLpBlok((vorig) => {
      const next = new Set(vorig);
      next.has(path) ? next.delete(path) : next.add(path);
      return next;
    });

  // Welke tab actief is (Overzicht / Funnel / Advertenties / Even Houvast), bewaard tussen bezoeken.
  const [tab, setTab] = useState<"overzicht" | "funnel" | "ads" | "eh">("overzicht");
  useEffect(() => {
    const s = localStorage.getItem("ttb_analytics_tab");
    if (s === "funnel" || s === "overzicht" || s === "ads" || s === "eh") setTab(s);
  }, []);
  const kiesTab = (t: "overzicht" | "funnel" | "ads" | "eh") => {
    setTab(t);
    try { localStorage.setItem("ttb_analytics_tab", t); } catch {}
  };

  useEffect(() => {
    fetch("/api/my-ip").then(r => r.json()).then(d => setMyIp(d.ip ?? null)).catch(() => {});
  }, []);

  // Duurzame zelf-uitsluiting: sluit het huidige IP automatisch uit zodra de admin
  // opent. Zo hoeft Ien nooit meer handmatig te togglen (de localStorage-schakelaar
  // wist Safari na 7 dagen) of een nieuw IP toe te voegen bij VPN-/IP-wisselingen.
  // De query-laag filtert op de IP-lijst, dus ook net-geregistreerde bezoeken vallen
  // alsnog weg. Server-side dedup voorkomt dubbele rijen.
  const autoExcludedRef = useRef(false);
  useEffect(() => {
    if (autoExcludedRef.current || !myIp || !excludedIps) return;
    autoExcludedRef.current = true;
    if (!excludedIps.some((e: any) => e.ip === myIp)) {
      addExcludedIp({ ip: myIp, label: "auto (admin-bezoek)" }).catch(() => {});
    }
  }, [myIp, excludedIps, addExcludedIp]);

  useEffect(() => {
    setLoadTimeout(false);
    const t = setTimeout(() => setLoadTimeout(true), 20000);
    return () => clearTimeout(t);
  }, [preset, from, to]);

  // Lijn-toggle states
  const [viewsActive, setViewsActive] = useState(true);
  const [uniqueActive, setUniqueActive] = useState(true);
  const [freeActive, setFreeActive] = useState(true);
  const [paidActive, setPaidActive] = useState(true);
  const [naActive, setNaActive] = useState(true);
  const [troostplekActive, setTroostplekActive] = useState(true);

  // Bereken totale conversies — alleen echte aankopen (betaald + Niet Alleen + Troostplek).
  // Gratis accounts zijn aanmeldingen/leads, geen conversie, en tellen hier niet mee.
  const totalConversions = useMemo(() => {
    if (!stats) return 0;
    return stats.dailyConversions.reduce(
      (sum: number, d: DailyConversion) => sum + d.paid + d.nietAlleen + (d.troostplek ?? 0),
      0
    );
  }, [stats]);

  // Lijngegevens voor bezoekengrafiek
  const visitLines: LineConfig[] = useMemo(() => {
    if (!stats) return [];
    return [
      {
        label: "Bezoeken",
        color: "#6d84a8",
        active: viewsActive,
        data: stats.dailyViews.map((d: DailyView) => ({ date: d.date, value: d.views })),
      },
      {
        label: "Uniek",
        color: "#68a87a",
        active: uniqueActive,
        data: stats.dailyViews.map((d: DailyView) => ({ date: d.date, value: d.unique })),
      },
    ];
  }, [stats, viewsActive, uniqueActive]);

  // Lijngegevens voor conversiegrafiek
  const conversionLines: LineConfig[] = useMemo(() => {
    if (!stats) return [];
    return [
      {
        label: "Gratis accounts",
        color: "#6d84a8",
        active: freeActive,
        data: stats.dailyConversions.map((d: DailyConversion) => ({
          date: d.date,
          value: d.freeAccounts,
        })),
      },
      {
        label: "Betaald abo",
        color: "#68a87a",
        active: paidActive,
        data: stats.dailyConversions.map((d: DailyConversion) => ({
          date: d.date,
          value: d.paid,
        })),
      },
      {
        label: "Niet Alleen",
        color: "#e8934a",
        active: naActive,
        data: stats.dailyConversions.map((d: DailyConversion) => ({
          date: d.date,
          value: d.nietAlleen,
        })),
      },
      {
        label: "Troostplek",
        color: "#9a74a8",
        active: troostplekActive,
        data: stats.dailyConversions.map((d: DailyConversion) => ({
          date: d.date,
          value: d.troostplek ?? 0,
        })),
      },
    ];
  }, [stats, freeActive, paidActive, naActive, troostplekActive]);

  function toggleVisitLine(label: string) {
    if (label === "Bezoeken") setViewsActive((v) => !v);
    if (label === "Uniek") setUniqueActive((v) => !v);
  }

  function toggleConversionLine(label: string) {
    if (label === "Gratis accounts") setFreeActive((v) => !v);
    if (label === "Betaald abo") setPaidActive((v) => !v);
    if (label === "Niet Alleen") setNaActive((v) => !v);
    if (label === "Troostplek") setTroostplekActive((v) => !v);
  }

  // Donut-grafiek berekening
  const donutData = useMemo(() => {
    if (!stats) return { mobile: 0, tablet: 0, desktop: 0, mobileAngle: 0, tabletAngle: 0 };
    const total = stats.devices.mobile + (stats.devices.tablet ?? 0) + stats.devices.desktop;
    const mobileAngle = total > 0 ? (stats.devices.mobile / total) * 360 : 0;
    const tabletAngle = total > 0 ? ((stats.devices.tablet ?? 0) / total) * 360 : 0;
    return { ...stats.devices, tablet: stats.devices.tablet ?? 0, mobileAngle, tabletAngle, total };
  }, [stats]);

  function describeArc(
    cx: number,
    cy: number,
    r: number,
    startAngle: number,
    endAngle: number
  ) {
    const toRad = (deg: number) => ((deg - 90) * Math.PI) / 180;
    const x1 = cx + r * Math.cos(toRad(startAngle));
    const y1 = cy + r * Math.sin(toRad(startAngle));
    const x2 = cx + r * Math.cos(toRad(endAngle));
    const y2 = cy + r * Math.sin(toRad(endAngle));
    const largeArc = endAngle - startAngle > 180 ? 1 : 0;
    return `M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}`;
  }

  // Laadscherm
  if (stats === undefined) {
    if (loadTimeout) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[300px] gap-4 text-center px-4">
          <BarChart3 size={32} className="text-primary-300" />
          <p className="text-primary-700 font-medium">Analytics konden niet worden geladen</p>
          <p className="text-sm text-primary-500 max-w-sm">
            Kon geen verbinding maken met de database. Ververs de pagina of log opnieuw in.
          </p>
          <button
            onClick={() => { setLoadTimeout(false); window.location.reload(); }}
            className="px-4 py-2 bg-primary-800 text-white rounded-lg text-sm hover:bg-primary-700 transition-colors"
          >
            Opnieuw proberen
          </button>
        </div>
      );
    }
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }

  const maxPageCount = stats.topPages[0]?.count ?? 1;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-primary-900 flex items-center gap-2">
            <BarChart3 size={22} className="text-primary-600" />
            Analytics
          </h1>
          <p className="text-sm text-primary-600 mt-1">Website bezoeken &amp; conversies</p>
        </div>

        {/* Tijdbereik dropdown */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <button
              onClick={() => setDropdownOpen((v) => !v)}
              className="flex items-center gap-2 px-3 py-2 bg-white border border-primary-200 rounded-lg text-sm font-medium text-primary-700 hover:bg-primary-50 transition-colors"
            >
              <Calendar size={14} className="text-primary-400" />
              {PRESETS.find((p) => p.key === preset)?.label ?? "Periode"}
              <ChevronDown size={14} className={`text-primary-400 transition-transform ${dropdownOpen ? "rotate-180" : ""}`} />
            </button>
            {dropdownOpen && (
              <div className="absolute right-0 top-full mt-1 w-52 bg-white border border-primary-200 rounded-xl shadow-lg z-20 py-1">
                {PRESETS.map((p) => (
                  <button
                    key={p.key}
                    onClick={() => { setPreset(p.key); setDropdownOpen(false); if (p.key !== "custom") { setCustomFrom(""); setCustomTo(""); } }}
                    className={`w-full text-left px-4 py-2 text-sm transition-colors ${preset === p.key ? "bg-primary-50 text-primary-900 font-medium" : "text-primary-700 hover:bg-primary-50"} ${p.divider ? "border-t border-primary-100 mt-1 pt-2" : ""}`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          {preset === "custom" && (
            <div className="flex items-center gap-1.5">
              <input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} className="px-2 py-1.5 rounded-lg text-sm border border-primary-200 text-primary-700 bg-white focus:outline-none focus:ring-1 focus:ring-primary-400" />
              <span className="text-primary-400 text-xs">–</span>
              <input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} className="px-2 py-1.5 rounded-lg text-sm border border-primary-200 text-primary-700 bg-white focus:outline-none focus:ring-1 focus:ring-primary-400" />
            </div>
          )}
        </div>
      </div>

      {/* Tabs: Overzicht vs Funnel & pagina's */}
      <div className="flex items-center gap-1 border-b border-primary-200">
        {([["overzicht", "Overzicht"], ["funnel", "Funnel & pagina's"], ["ads", "Advertenties"], ["eh", "Even Houvast"]] as const).map(([key, label]) => (
          <button
            key={key}
            onClick={() => kiesTab(key)}
            className={`px-4 py-2 text-sm font-medium -mb-px border-b-2 transition-colors ${tab === key ? "border-primary-600 text-primary-900" : "border-transparent text-primary-500 hover:text-primary-700"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "overzicht" && (<>

      {/* Nieuwe inschrijvingen banner. Teller + lijst beide op NL-kalenderdag
          (browser-lokaal), zodat ze altijd gelijklopen. */}
      {(() => {
        if (!recentRegs) return null;
        const vandaag = recentRegs.users.filter(
          (u: { createdAt: number; name: string; email: string }) => u.createdAt >= new Date().setHours(0, 0, 0, 0)
        );
        if (vandaag.length === 0) return null;
        return (
          <RecentLeadsBanner
            icon={Users}
            title={`${vandaag.length} nieuwe inschrijving${vandaag.length !== 1 ? "en" : ""} vandaag`}
            leads={vandaag.map((u: { createdAt: number; name: string; email: string }) => ({ createdAt: u.createdAt, name: u.name ?? null, email: u.email }))}
            periodeTotal={recentRegs.total}
          />
        );
      })()}

      {(() => {
        if (!recentHouvast) return null;
        const vandaag = recentHouvast.profielen.filter(
          (p: { createdAt: number }) => p.createdAt >= new Date().setHours(0, 0, 0, 0)
        );
        if (vandaag.length === 0) return null;
        return (
          <RecentLeadsBanner
            icon={Leaf}
            title={`${vandaag.length} nieuwe Houvast aanvra${vandaag.length !== 1 ? "gen" : "ag"} vandaag`}
            leads={vandaag}
            periodeTotal={recentHouvast.total}
          />
        );
      })()}

      {/* Totale lijst (huidige stand, los van de periode): alle leads ontdubbeld. */}
      {lijstOverzicht && <TotaleLijstBanner data={lijstOverzicht as any} />}

      {/* Sectie 1: Samenvattingskaarten */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          label="Totaal bezoeken"
          value={stats.totals.views.toLocaleString("nl-NL")}
          icon={Eye}
          color="#6d84a8"
        />
        <StatCard
          label="Unieke bezoekers"
          value={stats.totals.unique.toLocaleString("nl-NL")}
          icon={Users}
          color="#68a87a"
        />
        <StatCard
          label="Gem. tijd op site"
          value={formatDuration(stats.totals.avgDuration)}
          icon={TrendingUp}
          color="#9c6da8"
        />
        <StatCard
          label="Conversies"
          value={totalConversions.toLocaleString("nl-NL")}
          icon={Target}
          color="#e8934a"
        />
        <StatCard
          label="Conversie ratio"
          value={(stats as any).conversieRatio !== undefined ? (stats as any).conversieRatio + "%" : "–"}
          icon={TrendingUp}
          color="#4a8ae8"
        />
        <StatCard
          label={(stats as any).omzetGeschat ? "Omzet (geschat)" : "Omzet"}
          value={(stats as any).omzet !== undefined ? "€\u00a0" + (stats as any).omzet.toLocaleString("nl-NL", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "–"}
          icon={Euro}
          color="#4aab6e"
        />
      </div>

      {/* Bezoeken lijngrafiek */}
      <div className="bg-white rounded-xl border border-primary-200">
        <button onClick={() => setOpenBezoeken(v => !v)} className="w-full flex items-center justify-between p-6 text-left">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-semibold text-primary-900">Bezoeken</h2>
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-primary-100 text-primary-800 text-xs font-bold tabular-nums">
                {liveVisitors ?? 0}
              </span>
              <span className="text-xs text-primary-400">Live</span>
              <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
            </div>
          </div>
          <ChevronDown size={16} className={`text-primary-400 transition-transform ${openBezoeken ? "rotate-180" : ""}`} />
        </button>
        {openBezoeken && <div className="px-6 pb-6 space-y-6">
          <div>
            <SimpleLine lines={visitLines} height={200} />
            <ChartLegend lines={visitLines} onToggle={toggleVisitLine} />
          </div>
        </div>}
      </div>

      {/* ROW A: Betrokkenheid | Koopknop klikken | Houvast trechter (3-col, not collapsible) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Betrokkenheid */}
        <div className="bg-white rounded-xl border border-primary-200 p-5">
          <h3 className="text-sm font-semibold text-primary-800 mb-4">Betrokkenheid</h3>
          <div className="flex items-start justify-between mb-4 pb-4 border-b border-primary-100">
            <div>
              <p className="text-[10px] text-primary-400 mb-0.5">Terugkerend</p>
              <p className="text-lg font-bold text-primary-900">{stats.totals.returningVisitors ?? 0}</p>
              <p className="text-[10px] text-primary-400 mt-0.5">
                {stats.totals.unique > 0
                  ? `${Math.round(((stats.totals.returningVisitors ?? 0) / stats.totals.unique) * 100)}% van uniek`
                  : "–"}
              </p>
            </div>
            <div className="text-center">
              <p className="text-[10px] text-primary-400 mb-0.5">Bounce</p>
              <p className={`text-lg font-bold ${((stats.totals as any).bounceRate ?? 0) >= 70 ? "text-red-600" : "text-primary-900"}`}>{(stats.totals as any).bounceRate ?? 0}%</p>
              <p className="text-[10px] text-primary-400 mt-0.5">1 pagina, weg</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-primary-400 mb-0.5">Gem. verblijf</p>
              <p className="text-lg font-bold text-primary-900">{formatDuration(stats.totals.avgDuration)}</p>
              <p className="text-[10px] text-primary-400 mt-0.5">per bezoek</p>
            </div>
          </div>
          {(stats as any).topPageDurations?.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[10px] font-medium text-primary-500 mb-2">Gem. tijd per pagina</p>
              {(stats as any).topPageDurations.map((p: { path: string; avgDuration: number }) => (
                <div key={p.path} className="flex items-center justify-between text-xs">
                  <span className="text-primary-600 truncate max-w-[140px]">{p.path}</span>
                  <span className="text-primary-800 font-medium flex-shrink-0 ml-2">{formatDuration(p.avgDuration)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Koopknop klikken */}
        <div className="bg-white rounded-xl border border-primary-200 p-5">
          <h3 className="text-sm font-semibold text-primary-800 mb-4 flex items-center gap-2">
            <ShoppingCart size={15} className="text-primary-400" />
            Koopknop klikken
          </h3>
          {(stats as any).koopknopKlikken ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-primary-100">
                <span className="text-[10px] text-primary-400">Totaal klikken</span>
                <span className="text-lg font-bold text-primary-900">{(stats as any).koopknopKlikken.total}</span>
              </div>
              {(stats as any).koopknopKlikken.byPage.length === 0 ? (
                <p className="text-xs text-primary-400">Nog geen klikken in deze periode</p>
              ) : (
                <div className="space-y-1.5">
                  {(stats as any).koopknopKlikken.byPage.map((p: { path: string; count: number }) => (
                    <div key={p.path} className="flex items-center justify-between text-xs">
                      <span className="text-primary-600 truncate max-w-[140px]">{p.path}</span>
                      <span className="text-primary-800 font-medium flex-shrink-0 ml-2">{p.count}×</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-primary-400">Laden…</p>
          )}
        </div>

        {/* Houvast trechter */}
        <div className="bg-white rounded-xl border border-primary-200 p-5">
          <h2 className="text-sm font-semibold text-primary-800 mb-1 flex items-center gap-2">
            <Leaf size={15} className="text-green-600" />
            Houvast trechter
          </h2>
          <p className="text-xs text-primary-500 mb-5">Van aanvraag tot account in geselecteerde periode.</p>
          {featureStats ? (
            <div className="space-y-4">
              {/* Stap 1 */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-primary-600">Houvast aangevraagd</span>
                  <span className="text-sm font-bold text-primary-900">{featureStats.houvast.total}</span>
                </div>
                <div className="h-2.5 bg-primary-50 rounded-full overflow-hidden">
                  <div className="h-full rounded-full bg-green-400" style={{ width: "100%" }} />
                </div>
              </div>
              {/* Stap 2 */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-1.5 text-xs text-primary-600">
                    <ArrowRight size={10} className="text-primary-400" />
                    Account aangemaakt
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-primary-900">{featureStats.houvast.converted}</span>
                    {featureStats.houvast.total > 0 && (
                      <span className="text-xs text-primary-400">
                        {Math.round((featureStats.houvast.converted / featureStats.houvast.total) * 100)}%
                      </span>
                    )}
                  </div>
                </div>
                <div className="h-2.5 bg-primary-50 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-green-600"
                    style={{
                      width: featureStats.houvast.total > 0
                        ? `${Math.round((featureStats.houvast.converted / featureStats.houvast.total) * 100)}%`
                        : "0%",
                    }}
                  />
                </div>
              </div>
              {/* Stap 3 — echte eindconversie: Niet Alleen aangeschaft */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-1.5 text-xs text-primary-600">
                    <ArrowRight size={10} className="text-primary-400" />
                    Niet Alleen aangeschaft
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-primary-900">{featureStats.houvast.nietAlleen ?? 0}</span>
                    {featureStats.houvast.total > 0 && (
                      <span className="text-xs text-primary-400">
                        {Math.round(((featureStats.houvast.nietAlleen ?? 0) / featureStats.houvast.total) * 100)}%
                      </span>
                    )}
                  </div>
                </div>
                <div className="h-2.5 bg-primary-50 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-amber-500"
                    style={{
                      width: featureStats.houvast.total > 0
                        ? `${Math.round(((featureStats.houvast.nietAlleen ?? 0) / featureStats.houvast.total) * 100)}%`
                        : "0%",
                    }}
                  />
                </div>
              </div>
              <p className="text-xs text-primary-400 pt-1">
                Totaal ooit aangevraagd: <span className="font-semibold text-primary-600">{featureStats.houvast.allTime}</span>
              </p>

              {/* Lijst aanvragers */}
              {featureStats.houvast.list.length > 0 && (
                <div className="mt-4 pt-3 border-t border-primary-100">
                  <button
                    onClick={() => setShowList((v) => !v)}
                    className="flex items-center gap-1.5 text-xs text-primary-500 hover:text-primary-800 transition-colors mb-2"
                  >
                    <ArrowRight size={11} className={`transition-transform ${showList ? "rotate-90" : ""}`} />
                    {showList ? "Verberg" : "Toon"} {featureStats.houvast.list.length} aanvragers
                  </button>
                  {showList && (
                    <div className="space-y-0">
                      {featureStats.houvast.list.map((h: { email: string; name: string | null; createdAt: number; heeftAccount: boolean; heeftNietAlleen?: boolean }, i: number) => (
                        <div key={i} className="flex items-center justify-between text-xs py-1.5 border-b border-primary-50 last:border-0">
                          <div>
                            {h.name && <span className="font-medium text-primary-800 mr-1.5">{h.name}</span>}
                            <span className="text-primary-500">{h.email}</span>
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                            <span className="text-primary-400">
                              {new Date(h.createdAt).toLocaleDateString("nl-NL", { day: "numeric", month: "short" })}
                            </span>
                            {h.heeftNietAlleen ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-100 text-amber-800">Niet Alleen</span>
                            ) : h.heeftAccount ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-green-50 text-green-700">account</span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-primary-50 text-primary-400">geen account</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="text-xs text-primary-400">Laden…</div>
          )}
        </div>
      </div>

      {/* ROW B: Conversies & Pagina's (collapsible) — 3-col: Heatmap | Conversies | Pagina's */}
      <div className="bg-white rounded-xl border border-primary-200">
        <button onClick={() => setOpenConversies(v => !v)} className="w-full flex items-center justify-between px-6 py-4 text-left">
          <h2 className="text-base font-semibold text-primary-900">Conversies & Pagina's</h2>
          <ChevronDown size={16} className={`text-primary-400 transition-transform ${openConversies ? "rotate-180" : ""}`} />
        </button>
      </div>
      {openConversies && <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Heatmap */}
        <div className="bg-white rounded-xl border border-primary-200 p-6">
          <h2 className="text-base font-semibold text-primary-900 mb-4">Bezoeken per dag &amp; uur</h2>
          {stats.hourlyViews && stats.hourlyViews.some((d: any) => d.hours.some((c: number) => c > 0)) ? (() => {
            const heatDays = ["Ma", "Di", "Wo", "Do", "Vr", "Za", "Zo"];
            const heatMax = Math.max(...stats.hourlyViews.flatMap((d: any) => d.hours), 1);
            return (
              <div className="overflow-x-auto">
                <div style={{ minWidth: 280 }}>
                  <div className="flex mb-1 ml-8">
                    {heatDays.map((d) => (
                      <div key={d} className="flex-1 text-center text-[10px] font-medium text-primary-600">{d}</div>
                    ))}
                  </div>
                  {Array.from({ length: 24 }, (_, hour) => (
                    <div key={hour} className="flex items-center gap-0 mb-0.5">
                      <div className="w-7 text-right pr-1.5 text-[9px] text-primary-400 flex-shrink-0">
                        {hour % 2 === 0 ? `${hour}:00` : ""}
                      </div>
                      {stats.hourlyViews.map((d: any) => {
                        const count = d.hours[hour];
                        const intensity = count / heatMax;
                        return (
                          <div
                            key={d.dow}
                            className="flex-1 mx-0.5 rounded-sm h-4 group relative cursor-default"
                            style={{
                              backgroundColor: count === 0
                                ? "rgba(109,132,168,0.07)"
                                : `rgba(59,100,170,${0.15 + intensity * 0.85})`,
                            }}
                          >
                            {count > 0 && (
                              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block z-10 pointer-events-none">
                                <div className="bg-primary-900 text-white text-[10px] rounded px-1.5 py-0.5 whitespace-nowrap shadow">
                                  {heatDays[d.dow]} {hour}:00 — {count}×
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                  <div className="flex items-center gap-1.5 mt-2 ml-8">
                    <span className="text-[9px] text-primary-400">Minder</span>
                    {[0, 0.2, 0.4, 0.7, 1].map((v) => (
                      <div key={v} className="w-4 h-2.5 rounded-sm" style={{ backgroundColor: v === 0 ? "rgba(109,132,168,0.07)" : `rgba(59,100,170,${0.15 + v * 0.85})` }} />
                    ))}
                    <span className="text-[9px] text-primary-400">Meer</span>
                  </div>
                </div>
              </div>
            );
          })() : (
            <p className="text-xs text-primary-400">Geen data</p>
          )}
        </div>

        {/* Conversies grafiek */}
        <div className="bg-white rounded-xl border border-primary-200 p-6">
          <h2 className="text-base font-semibold text-primary-900 mb-4">Conversies</h2>
          <SimpleLine lines={conversionLines} height={200} />
          <ChartLegend lines={conversionLines} onToggle={toggleConversionLine} />
          {(stats as any).allSubTypes && (stats as any).allSubTypes.length > 0 && (
            <p className="text-[10px] text-primary-400 mt-3">
              Abonnementstypes in periode: {(stats as any).allSubTypes.join(", ")}
            </p>
          )}
        </div>

        {/* Populairste pagina's */}
        <div className="bg-white rounded-xl border border-primary-200 p-6">
          <h2 className="text-base font-semibold text-primary-900 mb-4">
            Populairste pagina&apos;s
          </h2>
          {stats.topPages.length === 0 ? (
            <p className="text-primary-400 text-sm">Geen data</p>
          ) : (
            <AllPagesList pages={stats.topPages} maxCount={maxPageCount} />
          )}
        </div>
      </div>}

      {/* ROW C: Apparaten & Samenvatting (collapsible) — 3-col: Apparaten | Samenvatting | Bron */}
      <div className="bg-white rounded-xl border border-primary-200">
        <button onClick={() => setOpenApparaten(v => !v)} className="w-full flex items-center justify-between px-6 py-4 text-left">
          <h2 className="text-base font-semibold text-primary-900">Apparaten & Samenvatting</h2>
          <ChevronDown size={16} className={`text-primary-400 transition-transform ${openApparaten ? "rotate-180" : ""}`} />
        </button>
      </div>
      {openApparaten && <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Apparaten */}
        <div className="bg-white rounded-xl border border-primary-200 p-6">
          <h2 className="text-base font-semibold text-primary-900 mb-4">Apparaten</h2>
          {donutData.total === 0 ? (
            <p className="text-primary-400 text-sm">Geen data</p>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <Monitor size={15} style={{ color: "#6d84a8" }} />
                  <span className="text-primary-700">Desktop</span>
                </div>
                <span className="text-primary-500 font-medium">
                  {Math.round((stats.devices.desktop / donutData.total) * 100)}%
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <Smartphone size={15} style={{ color: "#68a87a" }} />
                  <span className="text-primary-700">Mobiel</span>
                </div>
                <span className="text-primary-500 font-medium">
                  {Math.round((stats.devices.mobile / donutData.total) * 100)}%
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <Tablet size={15} style={{ color: "#e8934a" }} />
                  <span className="text-primary-700">Tablet</span>
                </div>
                <span className="text-primary-500 font-medium">
                  {Math.round((donutData.tablet / donutData.total) * 100)}%
                </span>
              </div>

              {/* Besturingssysteem (iOS / Android / …) */}
              {stats.besturingssystemen && stats.besturingssystemen.length > 0 && (() => {
                const osTotal = stats.besturingssystemen.reduce((s: number, o: { os: string; count: number }) => s + o.count, 0);
                if (osTotal === 0) return null;
                return (
                  <div className="pt-3 mt-1 border-t border-primary-100 space-y-2.5">
                    <p className="text-xs font-medium text-primary-400 uppercase tracking-wide">Systeem</p>
                    {stats.besturingssystemen.map((o: { os: string; count: number }) => (
                      <div key={o.os} className="flex items-center justify-between text-sm">
                        <span className="text-primary-700">{o.os}</span>
                        <span className="text-primary-500 font-medium">{Math.round((o.count / osTotal) * 100)}%</span>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          )}
        </div>

        {/* Samenvatting tabel */}
        <div className="bg-white rounded-xl border border-primary-200 p-6">
          <h2 className="text-base font-semibold text-primary-900 mb-4">Samenvatting</h2>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-primary-100">
              <tr>
                <td className="py-2 text-primary-600">Totaal bezoeken</td>
                <td className="py-2 text-right font-semibold text-primary-900">
                  {stats.totals.views.toLocaleString("nl-NL")}
                </td>
              </tr>
              <tr>
                <td className="py-2 text-primary-600">Unieke bezoekers</td>
                <td className="py-2 text-right font-semibold text-primary-900">
                  {stats.totals.unique.toLocaleString("nl-NL")}
                </td>
              </tr>
              <tr>
                <td className="py-2 text-primary-600">Gem. verblijfsduur</td>
                <td className="py-2 text-right font-semibold text-primary-900">
                  {formatDuration(stats.totals.avgDuration)}
                </td>
              </tr>
              <tr>
                <td className="py-2 text-primary-600">Gratis accounts</td>
                <td className="py-2 text-right font-semibold text-primary-900">
                  {stats.dailyConversions
                    .reduce((s: number, d: DailyConversion) => s + d.freeAccounts, 0)
                    .toLocaleString("nl-NL")}
                </td>
              </tr>
              <tr>
                <td className="py-2 text-primary-600">1 jaar toegang</td>
                <td className="py-2 text-right font-semibold text-primary-900">
                  {stats.dailyConversions
                    .reduce((s: number, d: DailyConversion) => s + d.paid, 0)
                    .toLocaleString("nl-NL")}
                </td>
              </tr>
              <tr>
                <td className="py-2 text-primary-600">Niet Alleen</td>
                <td className="py-2 text-right font-semibold text-primary-900">
                  {stats.dailyConversions
                    .reduce((s: number, d: DailyConversion) => s + d.nietAlleen, 0)
                    .toLocaleString("nl-NL")}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Bron */}
        <div className="bg-white rounded-xl border border-primary-200 p-6">
          <h2 className="text-base font-semibold text-primary-900 mb-4">Bron</h2>
          {!(stats as any).bronnen || (stats as any).bronnen.length === 0 ? (
            <p className="text-xs text-primary-400">Geen data</p>
          ) : (() => {
            const bronnen: { source: string; count: number; sessions?: number; pct: number }[] = (stats as any).bronnen;
            const top5 = bronnen.slice(0, 5);
            const totalPct = top5.reduce((s, b) => s + b.count, 0) || 1;
            // Build donut segments
            let angle = 0;
            const segments = top5.map((b) => {
              const sweep = (b.count / totalPct) * 360;
              const seg = { source: b.source, startAngle: angle, endAngle: angle + sweep };
              angle += sweep;
              return seg;
            });
            return (
              <div className="space-y-3">
                <div className="flex justify-center mb-2">
                  <svg viewBox="0 0 100 100" className="w-24 h-24" aria-hidden="true">
                    {segments.map((seg) => (
                      seg.endAngle - seg.startAngle > 0 && (
                        <path
                          key={seg.source}
                          d={describeArc(50, 50, 38, seg.startAngle, seg.endAngle >= 360 ? 359.99 : seg.endAngle)}
                          fill="none"
                          stroke={sourceColor(seg.source)}
                          strokeWidth={18}
                        />
                      )
                    ))}
                    {top5.length === 0 && (
                      <circle cx={50} cy={50} r={38} fill="none" stroke="#e2e8f0" strokeWidth={18} />
                    )}
                  </svg>
                </div>
                <div className="space-y-0">
                  {bronnen.map((b) => (
                    <div key={b.source} className="flex items-center justify-between text-sm py-1.5 border-b border-primary-50 last:border-0">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: sourceColor(b.source) }} />
                        <span className="text-primary-700">{b.source}</span>
                      </div>
                      <span className="text-primary-500 font-medium tabular-nums">
                        {b.sessions !== undefined ? `${b.sessions} ${b.sessions === 1 ? "bezoeker" : "bezoekers"} · ` : ""}{b.pct}%
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-primary-400 leading-snug pt-1">
                  Percentage en aantal zijn unieke bezoekers (sessies), niet pagina&apos;s. Eén bezoeker die veel pagina&apos;s bekijkt telt dus als 1.
                </p>
              </div>
            );
          })()}
        </div>
      </div>}

      </>)}

      {tab === "funnel" && (<>

      {/* Ad LP statistieken */}
      {adLpStats && (
        <div className="bg-white rounded-xl border border-primary-200">
          <button onClick={() => setOpenAdLp((v) => !v)} className="w-full flex items-center justify-between px-6 py-4 text-left">
            <div className="flex items-center gap-2">
              <Megaphone size={16} className="text-primary-500" />
              <span className="text-base font-semibold text-primary-900">Advertentie LP&apos;s</span>
              <span className="text-xs text-primary-400 font-normal">geselecteerde periode</span>
            </div>
            <ChevronDown size={16} className={`text-primary-400 transition-transform ${openAdLp ? "rotate-180" : ""}`} />
          </button>
          {openAdLp && (
            <div className="px-6 pb-6 overflow-x-auto">
              <p className="text-xs text-primary-500 mb-4">
                Alleen de homepagina en advertentie-landingspagina&apos;s. Bezoekers die via een e-maillink binnenkomen (rechtstreeks op de chat of hun account) staan hieronder bij &ldquo;Meest bezochte pagina&apos;s&rdquo;.
              </p>
              <table className="w-full text-sm min-w-[480px]">
                <thead>
                  <tr className="border-b border-primary-100">
                    <th className="py-2 text-left text-xs font-medium text-primary-500">Landingspagina</th>
                    <th className="py-2 text-right text-xs font-medium text-primary-500">Bezoeken</th>
                    <th className="py-2 text-right text-xs font-medium text-primary-500">Uniek</th>
                    <th className="py-2 text-right text-xs font-medium text-primary-500">Gem. tijd</th>
                    <th className="py-2 text-right text-xs font-medium text-primary-500">CTA klikken</th>
                    <th className="py-2 text-right text-xs font-medium text-primary-500">Checkout bereikt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-primary-50">
                  {adLpStats.map((lp: { slug: string; path: string; title: string; visits: number; unique: number; avgDuration: number; clicks: number; checkoutReaches: number }) => (
                    <tr key={lp.slug}>
                      <td className="py-2.5">
                        <span className="font-medium text-primary-800">{lp.title}</span>
                        <span className="block text-[11px] text-primary-400">{lp.path}</span>
                      </td>
                      <td className="py-2.5 text-right font-semibold text-primary-900">{lp.visits}</td>
                      <td className="py-2.5 text-right text-primary-600">{lp.unique}</td>
                      <td className="py-2.5 text-right text-primary-600">{lp.avgDuration > 0 ? formatDuration(lp.avgDuration) : "–"}</td>
                      <td className="py-2.5 text-right">
                        <span className={`font-semibold ${lp.clicks > 0 ? "text-green-700" : "text-primary-400"}`}>
                          {lp.clicks > 0 ? `${lp.clicks}×` : "–"}
                        </span>
                      </td>
                      <td className="py-2.5 text-right">
                        <span className={`font-semibold ${lp.checkoutReaches > 0 ? "text-green-700" : "text-primary-400"}`}>
                          {lp.checkoutReaches > 0 ? `${lp.checkoutReaches}×` : "–"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Meest bezochte pagina's — alle paden, inclusief chat/account via e-maillinks */}
      <div className="bg-white rounded-xl border border-primary-200">
        <button onClick={() => setOpenTopPaginas((v) => !v)} className="w-full flex items-center justify-between px-6 py-4 text-left">
          <div className="flex items-center gap-2">
            <BarChart3 size={16} className="text-primary-500" />
            <span className="text-base font-semibold text-primary-900">Meest bezochte pagina&apos;s</span>
            <span className="text-xs text-primary-400 font-normal">alle pagina&apos;s · geselecteerde periode</span>
          </div>
          <ChevronDown size={16} className={`text-primary-400 transition-transform ${openTopPaginas ? "rotate-180" : ""}`} />
        </button>
        {openTopPaginas && (
          <div className="px-6 pb-6">
            <p className="text-xs text-primary-500 mb-4">
              Waar bezoekers echt landen, inclusief het verkeer dat via een e-maillink binnenkomt (bijv. de chat op /benji of het account). Zo zie je welke mails mensen daadwerkelijk terugbrengen naar de site.
            </p>
            {stats.topPages.length === 0 ? (
              <p className="text-primary-400 text-sm">Geen data</p>
            ) : (
              <AllPagesList pages={stats.topPages} maxCount={maxPageCount} />
            )}
          </div>
        )}
      </div>

      {/* Afhaak-funnel — waar haken bezoekers af op checkout + LP */}
      {funnelStats && (
        <div className="bg-white rounded-xl border border-primary-200">
          <button onClick={() => setOpenFunnel((v) => !v)} className="w-full flex items-center justify-between px-6 py-4 text-left">
            <div className="flex items-center gap-2">
              <Filter size={16} className="text-primary-500" />
              <span className="text-base font-semibold text-primary-900">Afhaak-funnel</span>
              <span className="text-xs text-primary-400 font-normal">waar haken bezoekers af · geselecteerde periode</span>
            </div>
            <ChevronDown size={16} className={`text-primary-400 transition-transform ${openFunnel ? "rotate-180" : ""}`} />
          </button>
          {openFunnel && (
            <div className="px-6 pb-6 space-y-8">
              {/* Checkout-funnel per product */}
              <div>
                <h3 className="text-sm font-semibold text-primary-800 mb-1 flex items-center gap-2">
                  <ShoppingCart size={14} className="text-primary-500" /> Checkout
                </h3>
                <p className="text-xs text-primary-500 mb-4">Stap voor stap naar de betaling. Het percentage is t.o.v. iedereen die de checkout bereikte.</p>
                {funnelStats.checkout.filter((c: { slug: string }) => !c.slug.startsWith("even-houvast")).length === 0 ? (
                  <p className="text-sm text-primary-400 py-2">Nog geen checkout-bezoeken in deze periode.</p>
                ) : (
                  <div className="space-y-6">
                    {funnelStats.checkout.filter((c: { slug: string }) => !c.slug.startsWith("even-houvast")).map((c: {
                      slug: string; reached: number; details: number; termsClick: number; payClick: number; purchased: number;
                      warm?: { reached: number; details: number; payClick: number; purchased: number };
                      koud?: { reached: number; details: number; payClick: number; purchased: number };
                    }) => {
                      const base = c.reached || 1;
                      const steps = [
                        { label: "Checkout bereikt", value: c.reached },
                        { label: "Gegevens ingevuld", value: c.details },
                        { label: "Op betalen geklikt", value: c.payClick },
                        { label: "Betaald", value: c.purchased },
                      ];
                      return (
                        <div key={c.slug}>
                          <div className="text-xs font-medium text-primary-700 mb-2 truncate">{c.slug}</div>
                          <div className="space-y-1.5">
                            {steps.map((s, i) => {
                              const prev = i > 0 ? steps[i - 1].value : null;
                              const dropped = prev != null && prev > 0 ? prev - s.value : 0;
                              const dropPct = prev != null && prev > 0 ? Math.round((dropped / prev) * 100) : 0;
                              return (
                                <div key={s.label} className="flex items-center gap-3">
                                  <div className="w-36 flex-shrink-0 text-xs text-primary-700">{s.label}</div>
                                  <div className="flex-1 bg-primary-50 rounded-full h-5 overflow-hidden">
                                    <div className={`h-full rounded-full transition-all ${i === steps.length - 1 ? "bg-green-500" : "bg-primary-500"}`} style={{ width: `${Math.round((s.value / base) * 100)}%` }} />
                                  </div>
                                  <div className="w-24 flex-shrink-0 text-right text-xs">
                                    <span className="font-semibold text-primary-900">{s.value}</span>
                                    <span className="text-primary-400"> · {Math.round((s.value / base) * 100)}%</span>
                                  </div>
                                  <div className="w-20 flex-shrink-0 text-right text-[11px]">
                                    {dropped > 0 ? <span className="text-red-500">−{dropped} ({dropPct}%)</span> : <span className="text-primary-300">–</span>}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                          <div className="mt-2 ml-[9.75rem] text-[11px] text-primary-500">
                            Voorwaarden/privacy geopend: <span className="font-semibold text-primary-700">{c.termsClick}×</span>
                            <span className="text-primary-400"> · {Math.round((c.termsClick / base) * 100)}% van bezoekers</span>
                          </div>

                          {/* Warm tegenover koud: mensen die ons al kenden (terug uit een
                              mail of een eerder bezoek) gedragen zich anders dan mensen die
                              in hun eerste bezoek meteen doorklikken. */}
                          {((c.warm?.reached ?? 0) > 0 || (c.koud?.reached ?? 0) > 0) && (
                            <div className="mt-1.5 ml-[9.75rem] text-[11px] text-primary-500 space-y-0.5">
                              {[
                                { label: "Warm (uit mail of eerder bezoek)", d: c.warm! },
                                { label: "Koud (eerste bezoek, meteen door)", d: c.koud! },
                              ].map(({ label, d }) => (
                                <div key={label}>
                                  <span className="font-semibold text-primary-700">{label}:</span>{" "}
                                  {d.reached} bereikt · {d.details} ingevuld · {d.purchased} betaald
                                  {d.reached > 0 && (
                                    <span className="text-primary-400">
                                      {" "}({Math.round((d.details / d.reached) * 100)}% vult in)
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Blok-diepte per landingspagina */}
              <div>
                <h3 className="text-sm font-semibold text-primary-800 mb-1 flex items-center gap-2">
                  <Eye size={14} className="text-primary-500" /> Blok-diepte landingspagina&apos;s
                </h3>
                <p className="text-xs text-primary-500 mb-4">Hoe ver bezoekers door de blokken van een pagina komen. Elke pagina telt zijn eigen blokken; een blok telt zodra het in beeld komt (device-onafhankelijk). Blok 1 = 100% (iedereen die begon).</p>
                {funnelStats.lp.length === 0 ? (
                  <p className="text-sm text-primary-400 py-2">Nog geen blok-data in deze periode.</p>
                ) : (
                  <div className="space-y-2">
                    {funnelStats.lp.map((p: { path: string; totaalBlokken: number; blokken: { index: number; value: number }[] }) => {
                      const base = p.blokken[0]?.value || 1;
                      const open = openLpBlok.has(p.path);
                      const laatste = p.blokken[p.blokken.length - 1];
                      const eindPct = laatste ? Math.round((laatste.value / base) * 100) : 0;
                      return (
                        <div key={p.path} className="border border-primary-100 rounded-lg overflow-hidden">
                          <button
                            type="button"
                            onClick={() => toggleLpBlok(p.path)}
                            className="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-primary-50/50 transition-colors"
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <ChevronDown size={14} className={`text-primary-400 flex-shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
                              <span className="text-xs font-medium text-primary-700 truncate">{p.path}</span>
                            </span>
                            <span className="flex items-center gap-3 flex-shrink-0 text-[11px] text-primary-400">
                              {p.blokken.length > 0 && (
                                <span>tot blok {laatste.index} · <span className="font-semibold text-primary-600">{eindPct}%</span></span>
                              )}
                              <span>{p.totaalBlokken} blokken</span>
                            </span>
                          </button>
                          {open && (
                            <div className="px-3 pb-3 pt-1">
                              {p.blokken.length === 0 ? (
                                <p className="text-xs text-primary-400 py-1">Nog geen blok-meting op deze pagina (gaat vanaf nu meten).</p>
                              ) : (
                                <div className="space-y-1.5">
                                  {p.blokken.map((b, i) => (
                                    <div key={b.index} className="flex items-center gap-3">
                                      <div className="w-20 flex-shrink-0 text-xs text-primary-700">Blok {b.index}</div>
                                      <div className="flex-1 bg-primary-50 rounded-full h-5 overflow-hidden">
                                        <div className={`h-full rounded-full transition-all ${i === p.blokken.length - 1 ? "bg-green-500" : "bg-primary-500"}`} style={{ width: `${Math.round((b.value / base) * 100)}%` }} />
                                      </div>
                                      <div className="w-24 flex-shrink-0 text-right text-xs">
                                        <span className="font-semibold text-primary-900">{b.value}</span>
                                        <span className="text-primary-400"> · {Math.round((b.value / base) * 100)}%</span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Crawlers / bots — hoeveel geautomatiseerd verkeer er langskwam.
          Deze bezoeken tellen NIET mee in de cijfers hierboven (die zijn schoon),
          maar blijven hier zichtbaar zodat je ziet hoe hard je wordt bestookt. */}
      {botStats && (
        <div className="bg-white rounded-2xl border border-primary-100 p-6 mt-6">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-base font-semibold text-primary-900">Crawlers / bots</span>
            <span className="text-xs text-primary-400 font-normal">geautomatiseerd verkeer · geselecteerde periode</span>
          </div>
          <p className="text-xs text-primary-500 mb-5">
            Deze bezoeken zijn eruit gefilterd en tellen niet mee in je echte
            bezoekcijfers. Hier zie je wél hoeveel het er zijn.
          </p>
          <div className="grid grid-cols-3 gap-4 mb-5">
            <div className="bg-primary-50 rounded-xl p-4">
              <p className="text-2xl font-bold text-primary-900">{botStats.totaalBotBezoeken}</p>
              <p className="text-xs text-primary-500">bot-bezoeken</p>
            </div>
            <div className="bg-primary-50 rounded-xl p-4">
              <p className="text-2xl font-bold text-primary-900">{botStats.aandeelProcent}%</p>
              <p className="text-xs text-primary-500">van al het verkeer</p>
            </div>
            <div className="bg-primary-50 rounded-xl p-4">
              <p className="text-2xl font-bold text-primary-900">{botStats.topIps.length}</p>
              <p className="text-xs text-primary-500">verschillende bot-IP&apos;s</p>
            </div>
          </div>
          {botStats.totaalBotBezoeken === 0 ? (
            <p className="text-sm text-primary-400 py-2">Geen bot-verkeer gedetecteerd in deze periode.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-2">Welke bots (user-agent)</p>
                <div className="space-y-1">
                  {botStats.topUserAgents.map((u: { key: string; count: number }) => (
                    <div key={u.key} className="flex items-center justify-between gap-3 text-sm">
                      <span className="truncate text-primary-700" title={u.key}>{u.key}</span>
                      <span className="text-primary-500 flex-shrink-0">{u.count}</span>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-2 mt-5">Drukste bot-IP&apos;s</p>
                <div className="space-y-1">
                  {botStats.topIps.map((u: { key: string; count: number }) => (
                    <div key={u.key} className="flex items-center justify-between gap-3 text-sm">
                      <span className="truncate text-primary-700">{u.key}</span>
                      <span className="text-primary-500 flex-shrink-0">{u.count}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-2">Per dag</p>
                <div className="space-y-1">
                  {botStats.perDag.map((d: { date: string; count: number }) => (
                    <div key={d.date} className="flex items-center justify-between gap-3 text-sm">
                      <span className="text-primary-700">{d.date}</span>
                      <span className="text-primary-500 flex-shrink-0">{d.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      </>)}

      {tab === "ads" && (<>

      {/* Advertenties — per ad/campagne uit de tracking-URL van elke lead.
          Beantwoordt: welke advertentie levert aanvragen én klanten op? */}
      <div className="bg-white rounded-xl border border-primary-200">
        <div className="flex items-center gap-2 px-6 py-4 border-b border-primary-100">
          <Megaphone size={16} className="text-primary-500" />
          <span className="text-base font-semibold text-primary-900">Advertenties</span>
          <span className="text-xs text-primary-400 font-normal">geselecteerde periode · o.b.v. tracking-URL per aanvraag</span>
        </div>
        {!adsStats ? (
          <div className="px-6 py-10 text-center text-sm text-primary-400">Laden…</div>
        ) : adsStats.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-primary-400">
            Geen aanvragen in deze periode.
          </div>
        ) : (
          <div className="px-6 pb-6 pt-2 overflow-x-auto">
            <table className="w-full text-sm min-w-[560px]">
              <thead>
                <tr className="border-b border-primary-100">
                  <th className="py-2 text-left text-xs font-medium text-primary-500">Advertentie / campagne</th>
                  <th className="py-2 text-right text-xs font-medium text-primary-500">Aanvragen</th>
                  <th className="py-2 text-right text-xs font-medium text-primary-500">Klant geworden</th>
                  <th className="py-2 text-right text-xs font-medium text-primary-500">Conversie</th>
                  <th className="py-2 text-right text-xs font-medium text-primary-500">Omzet</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary-50">
                {adsStats.map((r: { campagne: string; ad: string; kanaal: string; getagd: boolean; aanvragen: number; klanten: number; conversie: number; omzet: number }, i: number) => (
                  <tr key={`${r.campagne}||${r.ad}||${i}`}>
                    <td className="py-2.5">
                      {/* Puur numerieke ad = Meta advertentie-ID → klikbaar naar Ads Manager (gefilterd op die ad). */}
                      {r.ad && /^\d{6,}$/.test(r.ad) ? (
                        <a
                          href={`https://www.facebook.com/adsmanager/manage/ads?act=902799219226299&selected_ad_ids=${r.ad}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-primary-600 hover:underline"
                          title="Open deze advertentie in Meta Ads Manager"
                        >
                          {r.ad} ↗
                        </a>
                      ) : (
                        <span className="font-medium text-primary-800">{r.ad || r.campagne}</span>
                      )}
                      {r.ad && (
                        <span className="block text-[11px] text-primary-400">{r.campagne}{r.kanaal ? ` · ${r.kanaal}` : ""}</span>
                      )}
                      {!r.getagd && (
                        <span className="inline-block mt-0.5 text-[10px] text-amber-600 bg-amber-50 rounded px-1.5 py-0.5">geen ad-tracking</span>
                      )}
                    </td>
                    <td className="py-2.5 text-right font-semibold text-primary-900">{r.aanvragen}</td>
                    <td className="py-2.5 text-right">
                      <span className={`font-semibold ${r.klanten > 0 ? "text-green-700" : "text-primary-400"}`}>
                        {r.klanten > 0 ? r.klanten : "–"}
                      </span>
                    </td>
                    <td className="py-2.5 text-right text-primary-600">{r.klanten > 0 ? `${r.conversie}%` : "–"}</td>
                    <td className="py-2.5 text-right text-primary-600">{r.omzet > 0 ? `€ ${r.omzet.toLocaleString("nl-NL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-4 text-[11px] leading-relaxed text-primary-400">
              Gegroepeerd op <code className="text-primary-500">utm_content</code> (advertentie) en <code className="text-primary-500">utm_campaign</code> (campagne) uit de landings-URL van elke aanvraag.
              &quot;Klant geworden&quot; = die aanvrager kocht later Niet Alleen. Rijen met &quot;geen ad-tracking&quot; hadden geen UTM-parameters in de URL.
            </p>
          </div>
        )}
      </div>

      </>)}

      {tab === "eh" && (<>
        {!ehStats ? (
          <div className="bg-white rounded-xl border border-primary-200 px-6 py-8 text-sm text-primary-400">Laden…</div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs text-primary-500 px-1 leading-relaxed">
              De warme Even Houvast-reis: vanuit de brief of een opvolgmail naar de kennismaking-carrousel, de brugpagina en de betaalpagina.
              &quot;Uit de mail&quot; = bezoekers die met herkomst <code className="text-primary-500">eh-mail</code> binnenkwamen. Eigen IP&apos;s zijn uitgesloten, elke bezoeker telt één keer per stap.
            </p>

            {/* Vanuit de mail aangeklikt */}
            <div className="bg-white rounded-xl border border-primary-200 px-6 py-5">
              <div className="flex items-center gap-2 mb-4">
                <Mail size={16} className="text-primary-500" />
                <span className="text-base font-semibold text-primary-900">Vanuit de mail aangeklikt</span>
                <span className="text-xs text-primary-400 font-normal">geselecteerde periode</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: "Taster geopend", value: ehStats.taster.reachedFromMail, sub: `van ${ehStats.taster.reached} totaal` },
                  { label: "Via de brief (dag 1)", value: ehStats.taster.dag1, sub: "vraag 1 aangeklikt" },
                  { label: "Via mail 3 (dag 13)", value: ehStats.taster.dag13, sub: "" },
                  { label: "Checkout uit mail", value: ehStats.ehCheckout.reduce((s: number, c: { reachedFromMail: number }) => s + c.reachedFromMail, 0), sub: "" },
                ].map((k) => (
                  <div key={k.label} className="rounded-lg border border-primary-100 bg-primary-50/40 px-3 py-3">
                    <div className="text-2xl font-bold text-primary-900 tabular-nums">{k.value}</div>
                    <div className="text-xs font-medium text-primary-700 mt-0.5">{k.label}</div>
                    {k.sub && <div className="text-[11px] text-primary-400">{k.sub}</div>}
                  </div>
                ))}
              </div>
            </div>

            {/* Carrousel (kennismaking-tour) */}
            <div className="bg-white rounded-xl border border-primary-200 px-6 py-5">
              <div className="flex items-center gap-2 mb-1">
                <Images size={16} className="text-primary-500" />
                <span className="text-base font-semibold text-primary-900">Carrousel</span>
                <span className="text-xs text-primary-400 font-normal">tot welk scherm mensen komen</span>
              </div>
              <p className="text-xs text-primary-500 mb-4">Percentage t.o.v. iedereen die de carrousel opende (scherm 1).</p>
              {(() => {
                const stappen: { i: number; count: number }[] = ehStats.tour.stappen;
                const base = stappen[0]?.count || 0;
                const labels = ["Openingsscherm", "Ochtendmail", "Je eigen plek", "Elke dag een vraag", "Ademoefening", "Herinneringen", "Dagboek (eind)", "Slotscherm"];
                if (base === 0) return <p className="text-sm text-primary-400 py-2">Nog geen carrousel-bezoeken in deze periode.</p>;
                return (
                  <div className="space-y-1.5">
                    {stappen.map((s, idx) => {
                      const prev = idx > 0 ? stappen[idx - 1].count : null;
                      const dropped = prev != null && prev > 0 ? prev - s.count : 0;
                      const dropPct = prev != null && prev > 0 ? Math.round((dropped / prev) * 100) : 0;
                      return (
                        <div key={s.i} className="flex items-center gap-3">
                          <div className="w-40 flex-shrink-0 text-xs text-primary-700 truncate">{idx + 1}. {labels[s.i] ?? `Scherm ${s.i}`}</div>
                          <div className="flex-1 bg-primary-50 rounded-full h-5 overflow-hidden">
                            <div className={`h-full rounded-full transition-all ${idx === stappen.length - 1 ? "bg-green-500" : "bg-primary-500"}`} style={{ width: `${Math.round((s.count / base) * 100)}%` }} />
                          </div>
                          <div className="w-24 flex-shrink-0 text-right text-xs">
                            <span className="font-semibold text-primary-900 tabular-nums">{s.count}</span>
                            <span className="text-primary-400"> · {Math.round((s.count / base) * 100)}%</span>
                          </div>
                          <div className="w-20 flex-shrink-0 text-right text-[11px]">
                            {dropped > 0 ? <span className="text-red-500">−{dropped} ({dropPct}%)</span> : <span className="text-primary-300">–</span>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
              <div className="mt-3 pt-3 border-t border-primary-100 text-[11px] text-primary-500">
                Doorgeklikt naar de brugpagina: <span className="font-semibold text-primary-700 tabular-nums">{ehStats.tour.brugClick}×</span>
              </div>
            </div>

            {/* Brugpagina */}
            <div className="bg-white rounded-xl border border-primary-200 px-6 py-5">
              <div className="flex items-center gap-2 mb-4">
                <Leaf size={16} className="text-primary-500" />
                <span className="text-base font-semibold text-primary-900">Brugpagina</span>
                <span className="text-xs text-primary-400 font-normal">/niet-alleen/waarom</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  { label: "Bereikt", value: ehStats.brug.reached, sub: `${ehStats.brug.reachedFromMail} uit de mail` },
                  { label: "Naar checkout geklikt", value: ehStats.brug.checkoutClick, sub: ehStats.brug.reached > 0 ? `${Math.round((ehStats.brug.checkoutClick / ehStats.brug.reached) * 100)}%` : "" },
                ].map((k) => (
                  <div key={k.label} className="rounded-lg border border-primary-100 bg-primary-50/40 px-3 py-3">
                    <div className="text-2xl font-bold text-primary-900 tabular-nums">{k.value}</div>
                    <div className="text-xs font-medium text-primary-700 mt-0.5">{k.label}</div>
                    {k.sub && <div className="text-[11px] text-primary-400">{k.sub}</div>}
                  </div>
                ))}
              </div>
            </div>

            {/* EH-checkout */}
            <div className="bg-white rounded-xl border border-primary-200 px-6 py-5">
              <div className="flex items-center gap-2 mb-4">
                <ShoppingCart size={16} className="text-primary-500" />
                <span className="text-base font-semibold text-primary-900">Even Houvast betaalpagina&apos;s</span>
              </div>
              {ehStats.ehCheckout.length === 0 ? (
                <p className="text-sm text-primary-400 py-2">Nog geen betaalpagina-bezoeken in deze periode.</p>
              ) : (
                <div className="space-y-6">
                  {ehStats.ehCheckout.map((c: { slug: string; reached: number; details: number; payClick: number; purchased: number; reachedFromMail: number }) => {
                    const base = c.reached || 1;
                    const steps = [
                      { label: "Checkout bereikt", value: c.reached },
                      { label: "Gegevens ingevuld", value: c.details },
                      { label: "Op betalen geklikt", value: c.payClick },
                      { label: "Betaald", value: c.purchased },
                    ];
                    return (
                      <div key={c.slug}>
                        <div className="text-xs font-medium text-primary-700 mb-2 truncate">{c.slug} <span className="text-primary-400 font-normal">· {c.reachedFromMail} uit de mail</span></div>
                        <div className="space-y-1.5">
                          {steps.map((s, i) => {
                            const prev = i > 0 ? steps[i - 1].value : null;
                            const dropped = prev != null && prev > 0 ? prev - s.value : 0;
                            const dropPct = prev != null && prev > 0 ? Math.round((dropped / prev) * 100) : 0;
                            return (
                              <div key={s.label} className="flex items-center gap-3">
                                <div className="w-36 flex-shrink-0 text-xs text-primary-700">{s.label}</div>
                                <div className="flex-1 bg-primary-50 rounded-full h-5 overflow-hidden">
                                  <div className={`h-full rounded-full transition-all ${i === steps.length - 1 ? "bg-green-500" : "bg-primary-500"}`} style={{ width: `${Math.round((s.value / base) * 100)}%` }} />
                                </div>
                                <div className="w-24 flex-shrink-0 text-right text-xs">
                                  <span className="font-semibold text-primary-900 tabular-nums">{s.value}</span>
                                  <span className="text-primary-400"> · {Math.round((s.value / base) * 100)}%</span>
                                </div>
                                <div className="w-20 flex-shrink-0 text-right text-[11px]">
                                  {dropped > 0 ? <span className="text-red-500">−{dropped} ({dropPct}%)</span> : <span className="text-primary-300">–</span>}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </>)}

      {tab === "overzicht" && (<>

      {/* Verliestype — meest gekozen (op basis van Niet Alleen-aankopen) */}
      {verliesTypeStats && (
        <div className="bg-white rounded-xl border border-primary-200">
          <button onClick={() => setOpenVerliesType((v) => !v)} className="w-full flex items-center justify-between px-6 py-4 text-left">
            <div className="flex items-center gap-2">
              <Heart size={16} className="text-primary-500" />
              <span className="text-base font-semibold text-primary-900">Verliestype — meest gekozen</span>
              <span className="text-xs text-primary-400 font-normal">{verliesTypeStats.total} aankopen · geselecteerde periode</span>
            </div>
            <ChevronDown size={16} className={`text-primary-400 transition-transform ${openVerliesType ? "rotate-180" : ""}`} />
          </button>
          {openVerliesType && (
            <div className="px-6 pb-6">
              {verliesTypeStats.rows.length === 0 ? (
                <p className="text-sm text-primary-400 py-4">Nog geen Niet Alleen-aankopen in deze periode.</p>
              ) : (
                (() => {
                  const maxCount = Math.max(...verliesTypeStats.rows.map((x: { count: number }) => x.count), 1);
                  return (
                    <div className="space-y-2.5">
                      {verliesTypeStats.rows.map((r: { code: string; label: string; emoji: string; count: number; pct: number }) => (
                        <div key={r.code} className="flex items-center gap-3">
                          <div className="w-44 flex-shrink-0 text-sm text-primary-800 truncate">
                            {r.emoji && <span className="mr-1">{r.emoji}</span>}{r.label}
                          </div>
                          <div className="flex-1 bg-primary-50 rounded-full h-5 overflow-hidden">
                            <div className="h-full rounded-full bg-primary-500 transition-all" style={{ width: `${(r.count / maxCount) * 100}%` }} />
                          </div>
                          <div className="w-20 flex-shrink-0 text-right text-sm">
                            <span className="font-semibold text-primary-900">{r.count}</span>
                            <span className="text-primary-400 text-xs"> · {r.pct}%</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()
              )}
            </div>
          )}
        </div>
      )}

      {/* Feature gebruik (standalone collapsible) */}
      <div className="bg-white rounded-xl border border-primary-200">
        <button onClick={() => setOpenFeatureGebruik(v => !v)} className="w-full flex items-center justify-between px-6 py-4 text-left">
          <div className="flex items-center gap-2">
            <BarChart3 size={16} className="text-primary-500" />
            <span className="text-base font-semibold text-primary-900">Feature gebruik</span>
          </div>
          <ChevronDown size={16} className={`text-primary-400 transition-transform ${openFeatureGebruik ? "rotate-180" : ""}`} />
        </button>
        {openFeatureGebruik && <div className="px-6 pb-6">
        <p className="text-xs text-primary-500 mb-5">Nieuw aangemaakt in geselecteerde periode.</p>
        {featureStats ? (
          <>
          <div className="space-y-3">
            {featureStats.features.map((f: { label: string; count: number; allTime: number }) => {
              const maxCount = Math.max(...featureStats.features.map((x: { count: number }) => x.count), 1);
              const Icon = f.label === "Reflecties" ? PencilLine
                : f.label === "Check-ins" ? CalendarCheck
                : f.label === "Doelen" ? Target
                : f.label === "Memories" ? Gem
                : Heart;
              return (
                <div key={f.label}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1.5 text-xs text-primary-700">
                      <Icon size={13} className="text-primary-400" />
                      {f.label}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-primary-900">{f.count}</span>
                      <span className="text-xs text-primary-400">/ {f.allTime} totaal</span>
                    </div>
                  </div>
                  <div className="h-2 bg-primary-50 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.round((f.count / maxCount) * 100)}%`,
                        backgroundColor: "rgba(109,132,168,0.65)",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
            {allGoals && allGoals.length > 0 && (
              <div className="mt-4 pt-3 border-t border-primary-100">
                <button onClick={() => setOpenDoelen(v => !v)} className="flex items-center gap-1.5 text-xs text-primary-500 hover:text-primary-800 transition-colors mb-2">
                  <ChevronDown size={13} className={`transition-transform ${openDoelen ? "rotate-180" : ""}`} />
                  Alle doelen in database ({allGoals.length})
                </button>
                {openDoelen && (
                  <div className="space-y-0 max-h-48 overflow-y-auto">
                    {allGoals.map((g: { id: string; title: string; email: string; createdAt: number }) => (
                      <div key={g.id} className="flex items-start justify-between text-xs py-1.5 border-b border-primary-50 last:border-0 gap-2">
                        <span className="text-primary-800 font-medium truncate flex-1">{g.title}</span>
                        <span className="text-primary-400 flex-shrink-0 truncate max-w-[140px]">{g.email}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <div className="text-xs text-primary-400">Laden…</div>
        )}
        </div>}
      </div>

      {/* Sectie 6: Beheer */}
      <div className="bg-white rounded-xl border border-primary-200">
        <button onClick={() => setOpenBeheer(v => !v)} className="w-full flex items-center justify-between px-6 py-4 text-left">
          <h2 className="text-base font-semibold text-primary-900">Beheer</h2>
          <ChevronDown size={16} className={`text-primary-400 transition-transform ${openBeheer ? "rotate-180" : ""}`} />
        </button>
      </div>
      {openBeheer && <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">

        {/* IP uitsluiting */}
        <div className="bg-white rounded-xl border border-primary-200 p-6">
          <h2 className="text-base font-semibold text-primary-900 mb-1 flex items-center gap-2">
            <Shield size={16} className="text-primary-500" />
            Mijn bezoeken uitsluiten
          </h2>
          <p className="text-xs text-primary-500 mb-4">Zet de schakelaar aan op dit apparaat en je bezoeken worden nooit meer geteld, ongeacht IP.</p>

          {/* Apparaat-vlag */}
          <TrackingToggle />

          {/* IP-lijst inklapbaar */}
          <IpExclusionList
            myIp={myIp}
            excludedIps={excludedIps ?? []}
            onAdd={(ip, label) => addExcludedIp({ ip, label: label ?? "Mijn IP" }).catch(() => {})}
            onRemove={(id) => removeExcludedIp({ id }).catch(() => {})}
          />
        </div>

        {/* Email uitsluiting (testbetalingen) */}
        <div className="bg-white rounded-xl border border-primary-200 p-6">
          <h2 className="text-base font-semibold text-primary-900 mb-1 flex items-center gap-2">
            <Shield size={16} className="text-primary-500" />
            Uitgesloten emails
          </h2>
          <p className="text-xs text-primary-500 mb-4">Betalingen van deze emails worden niet geteld als conversie.</p>

          {/* Nieuw email toevoegen */}
          <div className="flex gap-2 mb-3">
            <input
              type="email"
              value={newExcludedEmail}
              onChange={(e) => setNewExcludedEmail(e.target.value)}
              placeholder="email@voorbeeld.nl"
              className="flex-1 text-xs px-3 py-2 border border-primary-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary-400"
            />
            <button
              onClick={() => {
                if (!newExcludedEmail.trim()) return;
                addExcludedEmail({ email: newExcludedEmail.trim(), label: "Test" }).catch(() => {});
                setNewExcludedEmail("");
              }}
              className="flex items-center gap-1 text-xs px-3 py-2 bg-primary-100 text-primary-700 hover:bg-primary-200 rounded-lg transition-colors"
            >
              <Plus size={12} /> Toevoegen
            </button>
          </div>

          {/* Lijst */}
          <div className="space-y-2">
            {(excludedEmails ?? []).map((entry: any) => (
              <div key={entry._id} className="flex items-center justify-between text-xs bg-primary-50 rounded-lg px-3 py-2">
                <div>
                  <span className="text-primary-800">{entry.email}</span>
                  {entry.label && <span className="text-primary-500 ml-2">({entry.label})</span>}
                </div>
                <button
                  onClick={() => removeExcludedEmail({ id: entry._id }).catch(() => {})}
                  className="text-red-400 hover:text-red-600 transition-colors"
                >
                  <X size={14} />
                </button>
              </div>
            ))}
            {excludedEmails?.length === 0 && (
              <p className="text-xs text-primary-400">Nog geen emails uitgesloten.</p>
            )}
          </div>
        </div>

        {/* Data opruimen */}
        <div className="bg-white rounded-xl border border-primary-200 p-6">
          <h2 className="text-base font-semibold text-primary-900 mb-1 flex items-center gap-2">
            <Trash2 size={16} className="text-primary-500" />
            Data opruimen
          </h2>
          <p className="text-xs text-primary-500 mb-4">Verwijder testbezoeken van vóór de advertentiestart.</p>

          <div className="space-y-3">
            {[
              { label: "Vóór 7 maart 2026 (advertentiestart)", before: new Date("2026-03-07").getTime() },
            ].map(({ label, before }) => (
              <div key={before} className="flex items-center justify-between bg-primary-50 rounded-lg px-3 py-2.5">
                <span className="text-xs text-primary-700">{label}</span>
                <button
                  onClick={async () => {
                    if (!confirm(`Alle bezoeken vóór 7 maart verwijderen?`)) return;
                    const n = await deleteOldViews({ before }).catch(() => 0);
                    setCleanupMsg(`${n} bezoeken verwijderd.`);
                  }}
                  className="text-xs text-red-500 hover:text-red-700 font-medium transition-colors"
                >
                  Verwijderen
                </button>
              </div>
            ))}
            {cleanupMsg && (
              <p className="text-xs text-green-600 font-medium">{cleanupMsg}</p>
            )}
          </div>
        </div>

      </div>}

      </>)}
    </div>
  );
}
