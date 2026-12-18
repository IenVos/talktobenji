"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { useAdminQuery, useAdminMutation, useAdminAuth } from "../AdminAuthContext";
import { useConvex } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import {
  Newspaper, Plus, Edit, Trash2, Save, X, ExternalLink,
  BookOpen, RefreshCw, Image as ImageIcon, Link as LinkIcon, ArrowLeft, Search, CheckCircle, Signpost, Archive, ArchiveRestore,
} from "lucide-react";
import { FormatToolbar } from "@/components/admin/FormatToolbar";
import { usePreviewToken } from "../usePreviewToken";

type FaqItem = { question: string; answer: string };
type InternalLink = { label: string; slug: string };

type FormState = {
  slug: string;
  title: string;
  seoTitle: string;
  content: string;
  excerpt: string;
  metaDescription: string;
  pillarSlug: string;
  ctaKey: string;
  excerptCtaKey: string;
  sources: string;
  focusKeyword: string;
  publishedAt: string; // "YYYY-MM-DD"
  isLive: boolean;
  noindex: boolean;
  archived: boolean;
  faqItems: FaqItem[];
  internalLinks: InternalLink[];
  coverImageStorageId?: Id<"_storage">;
  coverImageFile: File | null;
  tags: string[];
  anchorPhrases: string;
};

const EMPTY_FORM: FormState = {
  slug: "",
  title: "",
  seoTitle: "",
  content: "",
  excerpt: "",
  metaDescription: "",
  pillarSlug: "",
  ctaKey: "",
  excerptCtaKey: "",
  sources: "",
  focusKeyword: "",
  publishedAt: new Date().toISOString().slice(0, 10),
  isLive: false,
  noindex: false,
  archived: false,
  faqItems: [{ question: "", answer: "" }],
  internalLinks: [{ label: "", slug: "" }, { label: "", slug: "" }],
  coverImageStorageId: undefined,
  coverImageFile: null,
  tags: [],
  anchorPhrases: "",
};

const STOP_WORDS = new Set(["de","het","een","en","of","in","van","aan","op","is","die","dat","te","ook","zijn","wat","hoe","er","naar","met","voor","door","bij","maar","als","om","tot","dan","zo","wel","niet","nog","je","ik","we","ze","hij","zij","haar","hun","hem","jij","u","dit","die","deze"]);

function suggestAnchorPhrases(title: string, focusKeyword: string): string[] {
  const suggestions: string[] = [];
  const fk = focusKeyword.trim().toLowerCase();

  // Focuszoekwoord altijd eerste keuze
  if (fk && fk.includes(" ")) suggestions.push(fk);

  // Genereer spans van 2–4 woorden, stopwoorden mogen binnen de span.
  // Gesorteerd op: focus-keywordwoorden zwaarst, dan inhoudelijke woorden, dan lengte.
  const clean = title.toLowerCase().replace(/[–—&]/g, " ").replace(/[^a-z0-9\s]/g, "").trim();
  const allWords = clean.split(/\s+/).filter(Boolean);
  const fkWords = new Set(fk.split(/\s+/).filter(w => w.length > 3 && !STOP_WORDS.has(w)));
  const contentWords = new Set(allWords.filter(w => w.length > 3 && !STOP_WORDS.has(w)));

  const candidates: { phrase: string; score: number }[] = [];
  for (let len = 4; len >= 2; len--) {
    for (let i = 0; i <= allWords.length - len; i++) {
      const span = allWords.slice(i, i + len);
      if (STOP_WORDS.has(span[0]) || STOP_WORDS.has(span[span.length - 1])) continue;
      const phrase = span.join(" ");
      if (suggestions.includes(phrase)) continue;
      const fkHits = span.filter(w => fkWords.has(w)).length;
      const contentHits = span.filter(w => contentWords.has(w)).length;
      candidates.push({ phrase, score: fkHits * 10 + contentHits * 2 + len });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  for (const c of candidates) {
    if (suggestions.length >= 10) break;
    if (!suggestions.includes(c.phrase)) suggestions.push(c.phrase);
  }

  return suggestions;
}

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 80);
}

// Tel echte links IN de lopende tekst: handmatige markdown-links naar /blog of /thema
// (relatief of met volledige talktobenji-URL). Dit is NIET het "Lees ook"-blok.
const INTERNAL_INLINE_LINK_RE = /\[[^\]]+\]\((?:https?:\/\/(?:www\.)?talktobenji\.com)?\/(?:blog|thema)\/[^)]+\)/g;
function countManualInlineLinks(content: string): number {
  return (content.match(INTERNAL_INLINE_LINK_RE) || []).length;
}
// Tel auto-links die de blogpagina in de tekst zet: ankerzinnen van andere artikelen
// (zelfde pillar, of alles als dit artikel geen pillar heeft) die in deze tekst voorkomen.
function countAutoInlineLinks(post: any, allPosts: any[]): number {
  const c = (post.content || "").toLowerCase();
  if (!c) return 0;
  let n = 0;
  for (const q of allPosts) {
    if (q._id === post._id) continue;
    if (post.pillarSlug && q.pillarSlug !== post.pillarSlug) continue;
    for (const ph of (q.anchorPhrases ?? [])) {
      if (ph.trim().length > 3 && c.includes(ph.toLowerCase())) { n++; break; }
    }
  }
  return n;
}

export default function AdminBlogPage() {
  const { adminToken } = useAdminAuth();
  const previewSecret = usePreviewToken();
  const convex = useConvex();
  const posts = useAdminQuery(api.blogPosts.list, {});
  const linkStats = useAdminQuery(api.blogPosts.listWithLinkStats, {});
  const pillars = useAdminQuery(api.pillars.list, {});
  const ctaBlocks = useAdminQuery(api.ctaBlocks.list, {});
  const createPost = useAdminMutation(api.blogPosts.create);
  const updatePost = useAdminMutation(api.blogPosts.update);
  const removePost = useAdminMutation(api.blogPosts.remove);
  const syncKb = useAdminMutation(api.blogPosts.syncToKnowledgeBase);
  const seedExample = useAdminMutation(api.blogPosts.seedExample);
  const generateUploadUrl = useAdminMutation(api.blogPosts.generateUploadUrl);
  const getImageUrl = useAdminMutation(api.blogPosts.getImageUrl);
  const applyLinks = useAdminMutation(api.blogPosts.applyLinkSuggestions);
  const removeAnchorPhrase = useAdminMutation(api.blogPosts.removeAnchorPhrase);
  const redirects = useAdminQuery(api.redirects.listAll, {});

  // Map: slug -> redirect-doel, zodat de lijst direct toont welk artikel een redirect heeft
  const redirectBySlug = useMemo(() => {
    const m = new Map<string, string>();
    for (const r of (redirects ?? []) as any[]) {
      const mt = /^\/blog\/([^/?#]+)/.exec(r.from);
      if (mt && r.active) m.set(mt[1], r.to);
    }
    return m;
  }, [redirects]);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<Id<"blogPosts"> | null>(null);
  const [filterPillar, setFilterPillar] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<"all" | "live" | "concept" | "archief" | "redirect">("all");
  const [search, setSearch] = useState("");
  const [listPage, setListPage] = useState(0);
  const LIST_PAGE_SIZE = 10;
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [syncingForm, setSyncingForm] = useState(false);
  const [syncFormDone, setSyncFormDone] = useState(false);
  const [scanLoading, setScanLoading] = useState(false);
  const [scanSentences, setScanSentences] = useState<any[] | null>(null);
  const [selectedPhrases, setSelectedPhrases] = useState<Record<string, string>>({});
  const [savedSlugs, setSavedSlugs] = useState<Set<string>>(new Set());
  const [incomingCheck, setIncomingCheck] = useState<{ slug: string; title: string; phrase: string }[] | null>(null);
  const [incomingLoading, setIncomingLoading] = useState(false);
  const [syncing, setSyncing] = useState<Id<"blogPosts"> | null>(null);
  const [syncDone, setSyncDone] = useState<Id<"blogPosts"> | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [insertingImage, setInsertingImage] = useState(false);
  const [insertingVideo, setInsertingVideo] = useState(false);
  const [videoCentered, setVideoCentered] = useState(false);
  const inlineVideoInputRef = useRef<HTMLInputElement>(null);
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState("");

  const handleImport = () => {
    const raw = importText
      .replace(/[—–]/g, " ")
      .replace(/  +/g, " ")
      .replace(/\n#{1,3} ?(vervolg|gerelateerde?|andere?|meer lezen|lees ook|suggesties|volgende|related)[^\n]*/gi, "\n__STRIP__")
      .replace(/\n__STRIP__[\s\S]*/i, "")
      .trimEnd();
    const lines = raw.split("\n");

    // 1. Titel + alle header-labels direct onder de # titel
    let title = "";
    let slug = "";
    let seoTitle = "";
    let metaDescription = "";
    let anchorPhrases = "";
    let parsedLinks: InternalLink[] = [];
    let bodyStart = 0;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.startsWith("# ")) {
        title = line.slice(2).trim();
        bodyStart = i + 1;
        continue;
      }
      if (bodyStart > 0) {
        const slugMatch = line.match(/^Slug:\s*(.+)/i);
        const seoMatch = line.match(/^SEO-titel:\s*(.+)/i);
        const metaMatch = line.match(/^Meta\s*description:\s*(.+)/i);
        const anchorMatch = line.match(/^Ankerzinnen:\s*(.+)/i);
        const linksMatch = line.match(/^Interne\s*links:\s*(.+)/i);
        if (slugMatch) { slug = slugMatch[1].trim(); continue; }
        if (seoMatch) { seoTitle = seoMatch[1].trim(); continue; }
        if (metaMatch) { metaDescription = metaMatch[1].trim(); continue; }
        if (anchorMatch) {
          anchorPhrases = anchorMatch[1].split("|")
            .map(s => s.trim().replace(/^["„'']|["'']\s*$/g, "").trim())
            .filter(Boolean).join("\n");
          continue;
        }
        if (linksMatch) {
          parsedLinks = linksMatch[1].split("|").map(s => {
            const m = s.match(/"([^"]+)"\s*(?:→|->)\s*\/(?:blog\/)?([^\s|]+)/);
            return m ? { label: m[1].trim(), slug: m[2].trim() } : null;
          }).filter(Boolean) as InternalLink[];
          continue;
        }
        // Stop zodra we een niet-label, niet-lege regel tegenkomen
        if (line.trim()) { bodyStart = i; break; }
      }
    }

    // 2. Losse velden (CAPS labels) eruit filteren — kunnen overal in de body zitten
    const CAPS_LABEL = /^(TITEL|SLUG|SAMENVATTING|SEO[-\s]?TITEL|META\s*DESCRIPTION|FOCUSZOEKWOORD|BRONNEN):\s*(.*)/i;
    let focusKeyword = "";
    let excerptFromVelden = "";
    const capsIndices = new Set<number>();
    for (let i = bodyStart; i < lines.length; i++) {
      const m = lines[i].match(CAPS_LABEL);
      if (!m) continue;
      capsIndices.add(i);
      const key = m[1].toUpperCase().replace(/[-\s]/g, "");
      const val = m[2].trim();
      if (key === "FOCUSZOEKWOORD") focusKeyword = val;
      if (key === "SAMENVATTING" && !excerptFromVelden) excerptFromVelden = val;
      if (key === "SLUG" && !slug) slug = val;
      if (key === "SEOTITEL" && !seoTitle) seoTitle = val;
      if (key === "METADESCRIPTION" && !metaDescription) metaDescription = val;
    }

    // 3. Splits body in secties op ## koppen (CAPS-label regels worden geskipt)
    const FAQ_HEADERS = /^##\s+(veelgestelde vragen|faq|vragen)/i;
    const SOURCES_HEADERS = /^##\s+(bronnen|bronvermelding|referenties|literatuur)/i;

    const body = lines.slice(bodyStart).filter((_, relIdx) => !capsIndices.has(relIdx + bodyStart));
    const contentLines: string[] = [];
    const faqLines: string[] = [];
    const sourcesLines: string[] = [];
    let mode: "content" | "faq" | "sources" = "content";

    for (const line of body) {
      if (FAQ_HEADERS.test(line)) { mode = "faq"; continue; }
      if (SOURCES_HEADERS.test(line)) { mode = "sources"; continue; }
      // Andere ## koppen gaan terug naar content
      if (/^##\s+/.test(line)) { mode = "content"; }
      if (mode === "faq") faqLines.push(line);
      else if (mode === "sources") sourcesLines.push(line);
      else contentLines.push(line);
    }

    // 4. Auto-quote: losse regels tussen aanhalingstekens → blockquote
    const processedContentLines = contentLines.map((line) => {
      if (line.startsWith("> ")) return line; // al een blockquote
      const q = line.trim();
      // Hele regel is één geciteerde zin: "..." of '...' of „..."
      if (/^["„''].{20,}["'']\s*$/.test(q)) {
        return `> ${q.replace(/^["„'']|["'']\s*$/g, "").trim()}`;
      }
      return line;
    });

    // 5. FAQ parsen: **Vraag?** of ### Vraag? gevolgd door antwoord
    const faqItems: FaqItem[] = [];
    let currentQ = "";
    let currentA: string[] = [];
    for (const line of faqLines) {
      const boldQ = line.match(/^\*\*(.+\??)\*\*\s*$/);
      const h3Q = line.match(/^###\s+(.+)/);
      if (boldQ || h3Q) {
        if (currentQ && currentA.join("").trim()) {
          faqItems.push({ question: currentQ, answer: currentA.join("\n").trim() });
        }
        currentQ = (boldQ?.[1] || h3Q?.[1] || "").trim();
        currentA = [];
      } else {
        currentA.push(line);
      }
    }
    if (currentQ && currentA.join("").trim()) {
      faqItems.push({ question: currentQ, answer: currentA.join("\n").trim() });
    }

    // 6. Samenvatting: zoek "In het kort:" alinea in content, anders SAMENVATTING uit losse velden
    let excerpt = "";
    const filteredContentLines: string[] = [];
    const contentBlocks = processedContentLines.join("\n").split(/\n\n+/);
    for (const block of contentBlocks) {
      const trimmed = block.trim();
      if (/^in het kort:/i.test(trimmed)) {
        excerpt = trimmed.replace(/^in het kort:\s*/i, "").trim();
      } else {
        filteredContentLines.push(trimmed);
      }
    }
    if (!excerpt && excerptFromVelden) excerpt = excerptFromVelden;

    // 7. Bronnen: strip - prefix
    const sources = sourcesLines
      .map((l) => l.replace(/^[-*]\s+/, "").trim())
      .filter(Boolean)
      .join("\n");

    setForm((f) => ({
      ...f,
      title: title && !f.title ? title : f.title,
      slug: (slug || (title ? slugify(title) : "")) && !f.slug ? (slug || slugify(title)) : f.slug,
      seoTitle: seoTitle || f.seoTitle,
      metaDescription: metaDescription || f.metaDescription,
      content: filteredContentLines.join("\n\n").replace(/^\n+/, "").trimEnd(),
      excerpt: excerpt || f.excerpt,
      faqItems: faqItems.length ? faqItems : f.faqItems,
      sources: sources || f.sources,
      focusKeyword: focusKeyword || f.focusKeyword,
      anchorPhrases: anchorPhrases || f.anchorPhrases,
      internalLinks: parsedLinks.length ? parsedLinks : f.internalLinks,
    }));
    setImportText("");
    setShowImport(false);
  };
  const coverInputRef = useRef<HTMLInputElement>(null);
  const inlineInputRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLTextAreaElement>(null);

  const inputClass = "w-full px-3 py-2 border border-primary-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-400";
  const labelClass = "block text-sm font-medium text-gray-700 mb-1";
  const labelSmClass = "block text-xs text-gray-500 mb-1";

  const set = (field: keyof FormState) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setCoverPreview(null);
    setShowForm(false);
    setIncomingCheck(null);
    setScanSentences(null);
    setSelectedPhrases({});
    setSavedSlugs(new Set());
  };

  // Status-rang: gearchiveerd onderaan, dan concept, live bovenaan (0 = bovenaan)
  const statusRank = (p: any) => (p.archived ? 2 : p.isLive ? 0 : 1);

  // Tellingen per status (voor de tabs)
  const statusCounts = useMemo(() => {
    const c = { all: 0, live: 0, concept: 0, archief: 0, redirect: 0 };
    for (const p of (posts ?? []) as any[]) {
      c.all++;
      if (p.archived) c.archief++;
      else if (p.isLive) c.live++;
      else c.concept++;
      if (redirectBySlug.has(p.slug)) c.redirect++;
    }
    return c;
  }, [posts, redirectBySlug]);

  // Gesorteerd + gefilterd + gepagineerd voor de artikellijst
  const sortedPosts = useMemo(() => {
    if (!posts) return [];
    const sorted = [...posts].sort((a: any, b: any) => {
      const r = statusRank(a) - statusRank(b);
      if (r !== 0) return r;
      return (b.publishedAt ?? b.createdAt ?? 0) - (a.publishedAt ?? a.createdAt ?? 0);
    });
    // Normaliseer: kleine letters, streepjes → spaties, overtollige spaties weg.
    const norm = (s: string) => s.toLowerCase().replace(/[-_/]+/g, " ").replace(/\s+/g, " ").trim();
    const queryWords = norm(search).split(" ").filter(Boolean);
    return sorted.filter((p: any) => {
      // Status-filter
      if (filterStatus === "live" && !(p.isLive && !p.archived)) return false;
      if (filterStatus === "concept" && !(!p.isLive && !p.archived)) return false;
      if (filterStatus === "archief" && !p.archived) return false;
      if (filterStatus === "redirect" && !redirectBySlug.has(p.slug)) return false;
      // Pillar-filter
      if (filterPillar !== "all" && (filterPillar === "" ? !!p.pillarSlug : p.pillarSlug !== filterPillar)) return false;
      // Zoekfilter: elk getypt woord moet ergens voorkomen (titel, slug, SEO-titel,
      // focus-keyword, meta, tags of ankerzinnen). Streepjes in de slug tellen als spaties.
      if (queryWords.length) {
        const hay = norm([p.title, p.seoTitle, p.slug, p.focusKeyword, p.metaDescription, ...(p.tags ?? []), ...(p.anchorPhrases ?? [])].filter(Boolean).join(" "));
        if (!queryWords.every((w) => hay.includes(w))) return false;
      }
      return true;
    });
  }, [posts, filterPillar, filterStatus, redirectBySlug, search]);

  // Actieve auto-links VANUIT het huidige artikel: ankerzinnen van andere artikelen die in de huidige tekst voorkomen
  const activeAnchorsFromHere = useMemo(() => {
    if (!posts || !form.content || !editingId) return [] as { targetId: string; targetSlug: string; targetTitle: string; phrase: string }[];
    const contentLower = form.content.toLowerCase();
    const result: { targetId: string; targetSlug: string; targetTitle: string; phrase: string }[] = [];
    for (const p of (posts as any[])) {
      if (p._id === editingId) continue;
      if (form.pillarSlug && p.pillarSlug !== form.pillarSlug) continue;
      // geen pillarSlug = cross-pillar artikel, linkt naar/van alles
      for (const phrase of (p.anchorPhrases ?? [])) {
        if (phrase.trim().length > 2 && contentLower.includes(phrase.toLowerCase())) {
          result.push({ targetId: p._id, targetSlug: p.slug, targetTitle: p.title, phrase });
          break;
        }
      }
    }
    return result;
  }, [posts, editingId, form.content, form.pillarSlug]);

  const totalPages = Math.ceil(sortedPosts.length / LIST_PAGE_SIZE);
  const pagedPosts = sortedPosts.slice(listPage * LIST_PAGE_SIZE, (listPage + 1) * LIST_PAGE_SIZE);

  const startEdit = (post: any) => {
    const publishDate = post.publishedAt
      ? new Date(post.publishedAt).toISOString().slice(0, 10)
      : new Date().toISOString().slice(0, 10);
    setForm({
      slug: post.slug,
      title: post.title,
      seoTitle: post.seoTitle ?? "",
      content: post.content,
      excerpt: post.excerpt ?? "",
      metaDescription: post.metaDescription ?? "",
      sources: post.sources ?? "",
      focusKeyword: post.focusKeyword ?? "",
      publishedAt: publishDate,
      isLive: post.isLive,
      archived: post.archived ?? false,
      faqItems: post.faqItems?.length ? post.faqItems : [{ question: "", answer: "" }],
      internalLinks: [
        post.internalLinks?.[0] ?? { label: "", slug: "" },
        post.internalLinks?.[1] ?? { label: "", slug: "" },
      ],
      coverImageStorageId: post.coverImageStorageId,
      coverImageFile: null,
      pillarSlug: post.pillarSlug ?? "",
      ctaKey: post.ctaKey ?? "",
      excerptCtaKey: (post as any).excerptCtaKey ?? "",
      tags: post.tags ?? [],
      anchorPhrases: (post as any).anchorPhrases?.join("\n") ?? "",
      noindex: (post as any).noindex ?? false,
    });
    setCoverPreview(post.coverImageUrl ?? null);
    setEditingId(post._id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const uploadFile = async (file: File): Promise<Id<"_storage">> => {
    const url = await generateUploadUrl();
    const res = await fetch(url, { method: "POST", body: file, headers: { "Content-Type": file.type } });
    const { storageId } = await res.json();
    return storageId as Id<"_storage">;
  };

  const insertImageAtCursor = async (file: File) => {
    setInsertingImage(true);
    try {
      const storageId = await uploadFile(file);
      const imageUrl = await getImageUrl({ storageId });
      if (!imageUrl || !contentRef.current) return;
      const ta = contentRef.current;
      const start = ta.selectionStart ?? ta.value.length;
      const before = ta.value.slice(0, start);
      const after = ta.value.slice(start);
      const insertion = `\n\n![](${imageUrl})\n\n`;
      const newVal = before + insertion + after;
      setForm((f) => ({ ...f, content: newVal }));
    } finally {
      setInsertingImage(false);
    }
  };

  const insertVideoAtCursor = async (file: File, centered: boolean) => {
    setInsertingVideo(true);
    try {
      const storageId = await uploadFile(file);
      const videoUrl = await getImageUrl({ storageId });
      if (!videoUrl || !contentRef.current) return;
      const ta = contentRef.current;
      const start = ta.selectionStart ?? ta.value.length;
      const before = ta.value.slice(0, start);
      const after = ta.value.slice(start);
      const tag = centered ? `[video:${videoUrl}:center]` : `[video:${videoUrl}]`;
      const insertion = `\n\n${tag}\n\n`;
      const newVal = before + insertion + after;
      setForm((f) => ({ ...f, content: newVal }));
    } finally {
      setInsertingVideo(false);
    }
  };

  const [saveSuccess, setSaveSuccess] = useState(false);

  // Auto-open artikel via ?edit=[id] URL param (nieuw tabblad flow)
  useEffect(() => {
    if (!posts || showForm) return;
    const params = new URLSearchParams(window.location.search);
    const editId = params.get("edit");
    if (!editId) return;
    const post = posts.find((p: any) => p._id === editId);
    if (post) startEdit(post);
  }, [posts]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-resize content textarea zonder te verspringen
  useEffect(() => {
    const ta = contentRef.current;
    if (!ta) return;
    const winScroll = window.scrollY;
    const taScroll = ta.scrollTop;
    ta.style.height = "auto";
    ta.style.height = Math.max(320, ta.scrollHeight) + "px";
    ta.scrollTop = taScroll;
    window.scrollTo({ top: winScroll, behavior: "instant" as ScrollBehavior });
  }, [form.content]);

  const buildPayload = async () => {
    let coverImageStorageId = form.coverImageStorageId;
    if (form.coverImageFile) {
      coverImageStorageId = await uploadFile(form.coverImageFile);
      setForm((f) => ({ ...f, coverImageFile: null, coverImageStorageId }));
    }
    const publishedAt = form.publishedAt ? new Date(form.publishedAt).getTime() : undefined;
    const faqItems = form.faqItems.filter((f) => f.question.trim() && f.answer.trim());
    const internalLinks = form.internalLinks.filter((l) => l.label.trim() && l.slug.trim());
    return {
      slug: form.slug.trim(),
      title: form.title.trim(),
      seoTitle: form.seoTitle.trim(),
      content: form.content.trim(),
      excerpt: form.excerpt.trim(),
      metaDescription: form.metaDescription.trim(),
      coverImageStorageId,
      publishedAt,
      isLive: form.archived ? false : form.isLive, // gearchiveerd = nooit publiek
      noindex: form.noindex || undefined,
      archived: form.archived,
      faqItems: faqItems.length ? faqItems : undefined,
      internalLinks: internalLinks.length ? internalLinks : [],
      pillarSlug: form.pillarSlug.trim(),
      ctaKey: form.ctaKey.trim() || undefined,
      excerptCtaKey: form.excerptCtaKey.trim() || undefined,
      tags: form.tags.length ? form.tags : undefined,
      sources: form.sources.trim(),
      focusKeyword: form.focusKeyword.trim() || undefined,
      anchorPhrases: form.anchorPhrases.trim()
        ? form.anchorPhrases.split("\n").map(s => s.trim()).filter(Boolean).slice(0, 3)
        : undefined,
    };
  };

  const handleSave = async () => {
    if (!form.slug.trim() || !form.title.trim() || !form.content.trim()) return;
    setSaving(true);
    try {
      const payload = await buildPayload();
      if (editingId) {
        await updatePost({ id: editingId, ...payload });
      } else {
        const newId = await createPost(payload) as Id<"blogPosts">;
        setEditingId(newId);
        // Toon auto-gegenereerde ankerzinnen als het veld leeg was
        if (!form.anchorPhrases.trim()) {
          const autoGenerated = suggestAnchorPhrases(form.title, form.focusKeyword).slice(0, 3).join("\n");
          if (autoGenerated) setForm(f => ({ ...f, anchorPhrases: autoGenerated }));
        }
      }
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const handleBack = async () => {
    if (form.slug.trim() && form.title.trim() && form.content.trim()) {
      setSaving(true);
      try {
        const payload = await buildPayload();
        if (editingId) {
          await updatePost({ id: editingId, ...payload });
        } else {
          await createPost(payload);
        }
      } finally {
        setSaving(false);
      }
    }
    resetForm();
  };

  const handleSync = async (id: Id<"blogPosts">) => {
    setSyncing(id);
    try {
      await syncKb({ id });
      setSyncDone(id);
      setTimeout(() => setSyncDone(null), 3000);
    } finally {
      setSyncing(null);
    }
  };

  const handleSeed = async () => {
    const id = await seedExample() as Id<"blogPosts">;
    const all = posts;
    const seeded = all?.find((p: any) => p._id === id);
    if (seeded) startEdit(seeded);
    else window.location.reload();
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-primary-900 flex items-center gap-2">
          <Newspaper size={28} className="text-primary-600" />
          Blog
        </h1>
        <p className="text-sm text-primary-700 mt-1">
          Artikelen voor SEO en AEO — FAQ en samenvatting worden automatisch aan de kennisbank toegevoegd.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-primary-200 p-6">
        <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
          <h2 className="font-semibold text-primary-900">
            {showForm ? (editingId ? "Artikel bewerken" : "Nieuw artikel") : "Artikelen"}
          </h2>
          {!showForm && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSeed}
                className="inline-flex items-center gap-2 px-3 py-2 border border-primary-300 text-primary-700 rounded-lg text-sm hover:bg-primary-50"
              >
                Voorbeeldartikel laden
              </button>
              <button
                type="button"
                onClick={() => { resetForm(); setShowForm(true); }}
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700"
              >
                <Plus size={18} />
                Nieuw artikel
              </button>
            </div>
          )}
        </div>

        {showForm && (
          <div className="space-y-5 mb-6">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={handleBack}
                disabled={saving}
                className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-primary-600 disabled:opacity-50"
              >
                <ArrowLeft size={16} />
                {saving ? "Opslaan…" : "Terug naar overzicht"}
              </button>
              {editingId && (
                <a
                  href={`/blog/${form.slug}${!form.isLive ? `?preview=${previewSecret}` : ""}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm text-primary-600 hover:underline"
                >
                  <ExternalLink size={15} />
                  {form.isLive ? "Bekijk artikel" : "Preview concept"}
                </a>
              )}
            </div>

            {/* Wijzigingen: automatisch logboek (changeLog) + handmatige SEO-notitie */}
            {editingId && (() => {
              const current = (posts ?? []).find((p: any) => p._id === editingId);
              if (!current) return null;
              const log = (current.changeLog ?? []) as { at: number; fields: string[]; note?: string }[];
              const latest = log.length ? log[log.length - 1] : null;
              if (!current.seoOptimizedAt && !latest) return null;
              const FIELD_LABELS: Record<string, string> = {
                slug: "slug", title: "titel", seoTitle: "SEO-titel", content: "tekst",
                excerpt: "samenvatting", metaDescription: "meta", coverImageStorageId: "afbeelding",
                publishedAt: "publicatiedatum", isLive: "live-status", faqItems: "FAQ",
                internalLinks: "interne links", pillarSlug: "pillar", sources: "bronnen",
                focusKeyword: "focuszoekwoord", ctaKey: "CTA", excerptCtaKey: "CTA (kort)",
                tags: "tags", anchorPhrases: "ankerzinnen", noindex: "noindex", archived: "archief",
              };
              const fmt = (ms: number) => new Date(ms).toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" });
              const labelFields = (fields: string[]) => fields.map((f) => FIELD_LABELS[f] ?? f).join(", ");
              return (
                <div className="px-3 py-2.5 bg-teal-50 border border-teal-200 rounded-lg space-y-1.5">
                  {latest && (
                    <p className="text-xs font-semibold text-teal-800 flex items-center gap-1.5">
                      <Search size={13} />
                      Laatst gewijzigd · {fmt(latest.at)} — {labelFields(latest.fields)}
                    </p>
                  )}
                  {current.seoOptimizedAt && (
                    <p className="text-xs text-teal-700">
                      Laatste SEO-ronde · {fmt(current.seoOptimizedAt)}
                      {current.seoNote && <span className="block mt-0.5 leading-relaxed">{current.seoNote}</span>}
                    </p>
                  )}
                  {log.length > 1 && (
                    <details className="text-xs text-teal-700">
                      <summary className="cursor-pointer select-none font-medium">Volledige geschiedenis ({log.length})</summary>
                      <ul className="mt-1 space-y-0.5 pl-1">
                        {[...log].reverse().map((e, i) => (
                          <li key={i}>
                            <span className="font-medium">{fmt(e.at)}</span> — {labelFields(e.fields)}
                            {e.note && <span className="opacity-80"> · {e.note}</span>}
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              );
            })()}

            {/* Titel + slug */}
            <div>
              <label className={labelClass}>Titel *</label>
              <input
                type="text"
                placeholder="Hoe er zijn voor iemand die rouwt"
                value={form.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setForm((f) => ({
                    ...f,
                    title,
                    slug: f.slug || slugify(title),
                  }));
                }}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelSmClass}>Slug (URL: /blog/slug)</label>
              <input
                type="text"
                value={form.slug}
                onChange={set("slug")}
                className={inputClass}
              />
            </div>

            {/* Tags */}
            <div>
              <label className={labelSmClass}>
                Tags <span className="text-gray-400">(thema-labels voor later groeperen — typ en druk Enter of komma)</span>
              </label>
              <div className={`${inputClass} flex flex-wrap gap-1.5 min-h-[38px] cursor-text`}
                onClick={() => document.getElementById("tag-input")?.focus()}>
                {form.tags.map((tag) => (
                  <span key={tag} className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary-100 text-primary-800 rounded-full text-xs font-medium">
                    {tag}
                    <button type="button" onClick={() => setForm((f) => ({ ...f, tags: f.tags.filter((t) => t !== tag) }))}
                      className="text-primary-400 hover:text-primary-700 leading-none">×</button>
                  </span>
                ))}
                <input
                  id="tag-input"
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.key === "Enter" || e.key === ",") && tagInput.trim()) {
                      e.preventDefault();
                      const tag = tagInput.trim().toLowerCase().replace(/,/g, "");
                      if (tag && !form.tags.includes(tag)) setForm((f) => ({ ...f, tags: [...f.tags, tag] }));
                      setTagInput("");
                    } else if (e.key === "Backspace" && !tagInput && form.tags.length) {
                      setForm((f) => ({ ...f, tags: f.tags.slice(0, -1) }));
                    }
                  }}
                  onBlur={() => {
                    const tag = tagInput.trim().toLowerCase().replace(/,/g, "");
                    if (tag && !form.tags.includes(tag)) setForm((f) => ({ ...f, tags: [...f.tags, tag] }));
                    setTagInput("");
                  }}
                  placeholder={form.tags.length ? "" : "kinderloosheid, zwangerschap…"}
                  className="flex-1 min-w-[120px] outline-none bg-transparent text-sm py-0.5"
                />
              </div>
            </div>

            {/* Cover afbeelding */}
            <div>
              <label className={labelSmClass}>Omslagafbeelding</label>
              {coverPreview && (
                <div className="mb-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={coverPreview} alt="Cover" className="w-full rounded-xl max-h-48 object-cover" />
                </div>
              )}
              <input ref={coverInputRef} type="file" accept="image/*" className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  setForm((f) => ({ ...f, coverImageFile: file }));
                  if (file) setCoverPreview(URL.createObjectURL(file));
                }}
              />
              <div className="flex gap-2">
                <button type="button" onClick={() => coverInputRef.current?.click()}
                  className="px-3 py-2 border border-primary-200 rounded-lg text-sm text-primary-700 hover:bg-primary-50 inline-flex items-center gap-2">
                  <ImageIcon size={15} />
                  {coverPreview ? "Andere afbeelding" : "Omslagafbeelding uploaden"}
                </button>
                {coverPreview && (
                  <button type="button" onClick={() => { setForm((f) => ({ ...f, coverImageFile: null, coverImageStorageId: undefined })); setCoverPreview(null); }}
                    className="px-3 py-2 border border-red-200 rounded-lg text-sm text-red-600 hover:bg-red-50">
                    Verwijderen
                  </button>
                )}
              </div>
            </div>

            {/* Samenvatting */}
            <div>
              <label className={labelClass}>
                Samenvatting{" "}
                <span className="text-xs text-gray-400 font-normal">— wordt direct aan kennisbank toegevoegd</span>
              </label>
              <textarea
                placeholder="Korte samenvatting van het artikel (2-3 zinnen)…"
                value={form.excerpt}
                onChange={set("excerpt")}
                rows={3}
                className={inputClass}
              />
            </div>

            {/* SEO titel + meta description */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelSmClass}>
                  SEO titel <span className="text-gray-400">(browser tab / Google — leeg = artikeltitel)</span>
                </label>
                <input
                  type="text"
                  placeholder="Bijv. Hoe er zijn voor iemand die rouwt — TTB"
                  value={form.seoTitle}
                  onChange={set("seoTitle")}
                  maxLength={70}
                  className={inputClass}
                />
                <p className="text-xs text-gray-400 mt-0.5">{form.seoTitle.length}/70</p>
              </div>
              <div>
                <label className={labelSmClass}>
                  Meta description <span className="text-gray-400">(max 155 tekens)</span>
                </label>
                <input
                  type="text"
                  placeholder="Wat staat er in de Google-snippet?"
                  value={form.metaDescription}
                  onChange={set("metaDescription")}
                  maxLength={155}
                  className={inputClass}
                />
                <p className="text-xs text-gray-400 mt-0.5">{form.metaDescription.length}/155</p>
              </div>
            </div>

            {/* Focuszoekwoord */}
            <div>
              <label className={labelSmClass}>Focuszoekwoord <span className="text-gray-400">(primair zoekwoord — voor overzicht en duplicate-check)</span></label>
              <input
                type="text"
                placeholder="Bijv. niet kunnen slapen van verdriet"
                value={form.focusKeyword}
                onChange={set("focusKeyword")}
                className={inputClass}
              />
              {(() => {
                const kw = form.focusKeyword.trim().toLowerCase();
                if (!kw || kw.length < 3) return null;
                const conflicts = [
                  ...(posts ?? []).filter((p: any) => p._id !== editingId && p.focusKeyword?.trim().toLowerCase() === kw).map((p: any) => ({ type: "artikel", title: p.title })),
                  ...(pillars ?? []).filter((p: any) => p.focusKeyword?.trim().toLowerCase() === kw).map((p: any) => ({ type: "pillar", title: p.title })),
                ];
                if (conflicts.length === 0) return null;
                return (
                  <div className="mt-1.5 flex items-start gap-1.5 px-3 py-2 bg-red-50 border border-red-200 rounded-lg">
                    <span className="text-red-500 text-xs mt-0.5">⚠</span>
                    <p className="text-xs text-red-700">
                      Al gebruikt in {conflicts.length === 1 ? "1 pagina" : `${conflicts.length} pagina's`}:{" "}
                      {conflicts.map((c, i) => (
                        <span key={i}><strong>{c.title}</strong>{i < conflicts.length - 1 ? ", " : ""}</span>
                      ))}
                    </p>
                  </div>
                );
              })()}
            </div>

            {/* Importeer van Claude */}
            <div className="border border-primary-200 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setShowImport((v) => !v)}
                className="w-full flex items-center justify-between px-4 py-3 bg-primary-50 text-sm font-medium text-primary-800 hover:bg-primary-100 transition-colors"
              >
                <span>Importeer van Claude of Koala</span>
                <span className="text-primary-400 text-xs">{showImport ? "▲ sluiten" : "▼ openen"}</span>
              </button>
              {showImport && (
                <div className="p-4 space-y-3 bg-white">
                  <p className="text-xs text-gray-500">Plak de volledige markdown-output van Claude of Koala. De eerste <code className="bg-gray-100 px-1 rounded"># Titel</code> gaat automatisch naar het titelvel (als dat nog leeg is).</p>
                  <textarea
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    placeholder={"# Artikeltitel\n\n## Inleiding\n\nPlak hier de Claude-output..."}
                    rows={10}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary-400 resize-y"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleImport}
                      disabled={!importText.trim()}
                      className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50 transition-colors"
                    >
                      Importeer naar content
                    </button>
                    <button
                      type="button"
                      onClick={() => { setImportText(""); setShowImport(false); }}
                      className="px-4 py-2 bg-gray-100 text-gray-600 rounded-lg text-sm hover:bg-gray-200 transition-colors"
                    >
                      Annuleer
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Pillar + CTA */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelSmClass}>Pillar pagina</label>
                <select
                  value={form.pillarSlug}
                  onChange={(e) => setForm((f) => ({ ...f, pillarSlug: e.target.value }))}
                  className={inputClass}
                >
                  <option value="">— Geen pillar —</option>
                  {(pillars ?? []).map((p: any) => (
                    <option key={p._id} value={p.slug}>{p.title}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelSmClass}>CTA blok (onderaan)</label>
                <select
                  value={form.ctaKey}
                  onChange={(e) => setForm((f) => ({ ...f, ctaKey: e.target.value }))}
                  className={inputClass}
                >
                  <option value="">— Standaard —</option>
                  <option value="none">— Uit (geen CTA) —</option>
                  {(ctaBlocks ?? []).map((c: any) => (
                    <option key={c._id} value={c.key}>{c.label || c.key}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelSmClass}>CTA na "In het kort"</label>
                <select
                  value={form.excerptCtaKey}
                  onChange={(e) => setForm((f) => ({ ...f, excerptCtaKey: e.target.value }))}
                  className={inputClass}
                >
                  <option value="">— Geen —</option>
                  {(ctaBlocks ?? []).map((c: any) => (
                    <option key={c._id} value={c.key}>{c.label || c.key}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Inhoud */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className={labelClass} style={{ marginBottom: 0 }}>Inhoud *</label>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400">**vet** · [link](url) · ![](url)</span>
                  <input ref={inlineInputRef} type="file" accept="image/*" className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) insertImageAtCursor(file);
                      if (inlineInputRef.current) inlineInputRef.current.value = "";
                    }}
                  />
                  <button type="button" onClick={() => inlineInputRef.current?.click()}
                    disabled={insertingImage}
                    className="inline-flex items-center gap-1 px-2 py-1 border border-primary-200 rounded text-xs text-primary-700 hover:bg-primary-50 disabled:opacity-50">
                    <ImageIcon size={13} />
                    {insertingImage ? "Uploaden…" : "Afbeelding invoegen"}
                  </button>
                  <input ref={inlineVideoInputRef} type="file" accept="video/mp4,video/webm,video/*" className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) insertVideoAtCursor(file, videoCentered);
                      if (inlineVideoInputRef.current) inlineVideoInputRef.current.value = "";
                    }}
                  />
                  <div className="inline-flex items-center border border-purple-200 rounded overflow-hidden">
                    <button type="button" onClick={() => inlineVideoInputRef.current?.click()}
                      disabled={insertingVideo}
                      className="inline-flex items-center gap-1 px-2 py-1 text-xs text-purple-700 hover:bg-purple-50 disabled:opacity-50">
                      🎬 {insertingVideo ? "Uploaden…" : "Video invoegen"}
                    </button>
                    <button type="button" title={videoCentered ? "Gecentreerd" : "Volledige breedte"}
                      onClick={() => setVideoCentered(v => !v)}
                      className={`px-1.5 py-1 text-xs border-l border-purple-200 transition-colors ${videoCentered ? "bg-purple-100 text-purple-800" : "text-purple-400 hover:bg-purple-50"}`}>
                      {videoCentered ? "▣" : "▬"}
                    </button>
                  </div>
                </div>
              </div>
              <FormatToolbar
                textareaRef={contentRef}
                value={form.content}
                onChange={(v) => setForm((f) => ({ ...f, content: v }))}
                ctaBlocks={(ctaBlocks ?? []).map((c: any) => ({ key: c.key, label: c.label || c.key }))}
              />
              <textarea
                ref={contentRef}
                placeholder="Schrijf hier het artikel..."
                value={form.content}
                onChange={set("content")}
                style={{ minHeight: "320px", resize: "none", overflow: "hidden" }}
                className={inputClass + " font-mono text-xs leading-relaxed rounded-t-none"}
              />
              {/* Teller: echte interne links IN de lopende tekst (niet het Lees ook-blok) */}
              {(() => {
                const manual = countManualInlineLinks(form.content);
                const auto = activeAnchorsFromHere.length;
                const total = manual + auto;
                const tone = total === 0 ? "bg-red-50 border-red-200 text-red-700"
                  : total === 1 ? "bg-amber-50 border-amber-200 text-amber-800"
                  : "bg-green-50 border-green-200 text-green-800";
                return (
                  <div className={`mt-2 px-3 py-2 rounded-lg border text-xs flex items-start gap-1.5 ${tone}`}>
                    <LinkIcon size={13} className="mt-0.5 shrink-0" />
                    <span>
                      <strong>{total} interne {total === 1 ? "link" : "links"} in de lopende tekst</strong>
                      {" "}({manual} handmatig, {auto} automatisch via ankerzinnen).
                      {total === 0 && " Zet minstens één link in de tekst zelf met [tekst](/blog/slug). Het \"Lees ook\"-blok hieronder telt hier niet mee."}
                      {total === 1 && " Eén is mager voor een artikel — overweeg er nog één."}
                    </span>
                  </div>
                );
              })()}
            </div>

            {/* FAQ */}
            <div className="border-t border-primary-100 pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-primary-900 flex items-center gap-2">
                  <BookOpen size={16} />
                  FAQ{" "}
                  <span className="text-xs text-gray-400 font-normal">— wordt direct aan kennisbank toegevoegd</span>
                </p>
                <button type="button"
                  onClick={() => setForm((f) => ({ ...f, faqItems: [...f.faqItems, { question: "", answer: "" }] }))}
                  className="text-xs text-primary-600 hover:underline">
                  + Vraag toevoegen
                </button>
              </div>
              {form.faqItems.map((faq, i) => (
                <div key={i} className="space-y-2 p-3 bg-primary-50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-gray-600">Vraag {i + 1}</span>
                    {form.faqItems.length > 1 && (
                      <button type="button"
                        onClick={() => setForm((f) => ({ ...f, faqItems: f.faqItems.filter((_, j) => j !== i) }))}
                        className="text-xs text-red-500 hover:underline">
                        Verwijderen
                      </button>
                    )}
                  </div>
                  <input type="text" placeholder="Vraag…" value={faq.question}
                    onChange={(e) => setForm((f) => ({ ...f, faqItems: f.faqItems.map((q, j) => j === i ? { ...q, question: e.target.value } : q) }))}
                    className={inputClass} />
                  <textarea placeholder="Antwoord…" value={faq.answer} rows={2}
                    onChange={(e) => setForm((f) => ({ ...f, faqItems: f.faqItems.map((q, j) => j === i ? { ...q, answer: e.target.value } : q) }))}
                    className={inputClass} />
                </div>
              ))}
            </div>

            {/* Ankerzinnen */}
            <div className="border-t border-primary-100 pt-4 space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <label className={labelSmClass + " mb-0"}>
                  Ankerzinnen <span className="text-gray-400 font-normal">(max 3 — één per regel)</span>
                </label>
                {form.title.trim().length > 4 && (
                  <button type="button"
                    onClick={() => {
                      const generated = suggestAnchorPhrases(form.title, form.focusKeyword).slice(0, 3).join("\n");
                      setForm(f => ({ ...f, anchorPhrases: generated }));
                    }}
                    className="text-xs text-primary-600 hover:underline flex items-center gap-1">
                    ✦ Auto-aanvullen
                  </button>
                )}
              </div>

              {/* Pillar dekt al */}
              {form.pillarSlug && (() => {
                const pillar = (pillars ?? []).find((p: any) => p.slug === form.pillarSlug);
                const phrases: string[] = (pillar as any)?.anchorPhrases ?? [];
                if (!phrases.length) return null;
                return (
                  <div className="px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg">
                    <p className="text-xs text-stone-500">
                      <span className="font-medium">Pillar linkt al automatisch via:</span>{" "}
                      {phrases.map((p, i) => (
                        <span key={i} className="inline-block bg-stone-100 text-stone-600 rounded px-1.5 py-0.5 text-[11px] mr-1">{p}</span>
                      ))}
                    </p>
                    <p className="text-[11px] text-stone-400 mt-1">Deze woorden hoef je hier niet te herhalen — voeg zinnen toe die specifiek naar dit artikel linken.</p>
                  </div>
                );
              })()}

              <textarea
                value={form.anchorPhrases}
                onChange={e => setForm(f => ({ ...f, anchorPhrases: e.target.value }))}
                rows={3}
                placeholder={"niet kunnen slapen door rouw\nrouw en slaap\nwakker liggen van verdriet"}
                className={inputClass}
              />
              {(() => {
                const suggestions = suggestAnchorPhrases(form.title, form.focusKeyword);
                const active = form.anchorPhrases.split("\n").map(s => s.trim()).filter(Boolean);
                // Filter ook al door de pillar gedekte phrases weg
                const pillarPhrases = new Set(
                  ((pillars ?? []).find((p: any) => p.slug === form.pillarSlug) as any)?.anchorPhrases ?? []
                );
                const unused = suggestions.filter(s => !active.includes(s) && !pillarPhrases.has(s));
                if (!unused.length) return null;
                return (
                  <div className="space-y-1.5">
                    <p className="text-xs text-gray-400">Suggesties (klik om toe te voegen):</p>
                    <div className="flex flex-wrap gap-1.5">
                      {unused.map(s => (
                        <button key={s} type="button"
                          onClick={() => setForm(f => ({ ...f, anchorPhrases: f.anchorPhrases ? f.anchorPhrases.trim() + "\n" + s : s }))}
                          className="px-2.5 py-1 text-xs bg-primary-50 border border-primary-200 text-primary-700 rounded-full hover:bg-primary-100 transition-colors">
                          + {s}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}
              {/* Incoming links preview — alleen voor concepten met ankerzinnen en pillar */}
              {!form.isLive && form.anchorPhrases.trim() && form.pillarSlug && (
                <div className="border border-blue-200 rounded-lg bg-blue-50 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-blue-800 leading-snug">Welke live artikelen linken straks automatisch naar jou?</p>
                    <button
                      type="button"
                      disabled={incomingLoading}
                      onClick={async () => {
                        setIncomingLoading(true);
                        setIncomingCheck(null);
                        try {
                          const phrases = form.anchorPhrases.split("\n").map(s => s.trim()).filter(Boolean);
                          const results = await convex.query(api.blogPosts.previewIncomingLinks, {
                            adminToken: adminToken ?? "",
                            anchorPhrases: phrases,
                            pillarSlug: form.pillarSlug || undefined,
                            excludeSlug: form.slug,
                          });
                          setIncomingCheck(results as any[]);
                        } finally {
                          setIncomingLoading(false);
                        }
                      }}
                      className="flex-shrink-0 flex items-center gap-1.5 px-2.5 py-1 text-xs bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                    >
                      {incomingLoading ? "Checken…" : "Controleer"}
                    </button>
                  </div>
                  {incomingCheck !== null && (
                    incomingCheck.length === 0 ? (
                      <p className="text-xs text-blue-600 italic">
                        Geen live artikelen bevatten jouw ankerzinnen nu al. Zodra nieuwe artikelen in dezelfde pillar jouw zinnen gebruiken, verschijnen de links automatisch.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        <p className="text-xs text-blue-700 font-medium">
                          {incomingCheck.length} artikel{incomingCheck.length !== 1 ? "en krijgen" : " krijgt"} automatisch een link naar jou zodra je live gaat:
                        </p>
                        {incomingCheck.map((r, i) => (
                          <div key={i} className="flex items-start gap-2 text-xs">
                            <span className="text-green-600 font-bold mt-0.5 flex-shrink-0">✓</span>
                            <span>
                              <span className="text-blue-900 font-medium">{r.title}</span>
                              <span className="text-blue-400 ml-1">via &ldquo;{r.phrase}&rdquo;</span>
                            </span>
                          </div>
                        ))}
                      </div>
                    )
                  )}
                </div>
              )}
            </div>

            {/* Interne links */}
            <div className="border-t border-primary-100 pt-4 space-y-3">
              <p className="text-sm font-medium text-primary-900 flex items-center gap-2">
                <LinkIcon size={16} />
                Interne links <span className="text-xs text-gray-400 font-normal">(max 2)</span>
              </p>
              {/* Checkbox-lijst met artikelen uit dezelfde pillar — gesorteerd op minste inkomende links */}
              {form.pillarSlug && (() => {
                const incomingMap = new Map<string, number>(
                  (linkStats ?? []).map((s: any) => [s.slug, s.incomingLinkCount])
                );
                const siblings = (posts ?? [])
                  .filter((p: any) => p.pillarSlug === form.pillarSlug && p._id !== editingId)
                  .sort((a: any, b: any) => (incomingMap.get(a.slug) ?? 0) - (incomingMap.get(b.slug) ?? 0));
                if (!siblings.length) return (
                  <p className="text-xs text-gray-400 italic">Nog geen andere artikelen in deze pillar.</p>
                );
                const activeCount = form.internalLinks.filter(l => l.slug.trim()).length;
                return (
                  <div className="p-3 bg-stone-50 rounded-lg border border-stone-200 space-y-2">
                    <p className="text-xs text-gray-500">Kies uit artikelen in dezelfde pillar — <span className="text-amber-600 font-medium">gesorteerd op minste inkomende links</span> (max 2):</p>
                    {siblings.map((p: any) => {
                      const isChecked = form.internalLinks.some(l => l.slug === p.slug);
                      const incoming = incomingMap.get(p.slug) ?? 0;
                      const badgeColor = incoming === 0 ? "bg-red-100 text-red-600" : incoming === 1 ? "bg-amber-100 text-amber-600" : "bg-green-100 text-green-600";
                      return (
                        <label key={p._id} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            disabled={!isChecked && activeCount >= 2}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setForm((f) => {
                                  const links = [...f.internalLinks];
                                  const emptyIdx = links.findIndex(l => !l.slug.trim());
                                  if (emptyIdx >= 0) links[emptyIdx] = { label: p.title, slug: p.slug };
                                  return { ...f, internalLinks: links };
                                });
                              } else {
                                setForm((f) => ({
                                  ...f,
                                  internalLinks: f.internalLinks.map(l =>
                                    l.slug === p.slug ? { label: "", slug: "" } : l
                                  ),
                                }));
                              }
                            }}
                            className="rounded border-primary-300 text-primary-600"
                          />
                          <span className={`text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center flex-shrink-0 ${badgeColor}`}>{incoming}</span>
                          <span className="text-sm text-gray-700 leading-tight">{p.title}</span>
                        </label>
                      );
                    })}
                  </div>
                );
              })()}
              {/* Scan op links */}
              {form.content.trim().length > 100 && (
                <div className="border border-primary-200 rounded-lg bg-primary-50 p-3 space-y-3">
                  {form.title && (
                    <p className="text-xs text-gray-500 truncate font-medium" title={form.title}>📄 {form.title}</p>
                  )}
                  {/* Actieve links — altijd zichtbaar zodra het artikel voldoende tekst heeft */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">Actieve auto-links vanuit dit artikel</p>
                    {activeAnchorsFromHere.length === 0 ? (
                      <p className="text-[10px] text-gray-400 italic">Nog geen ankerzinnen van andere artikelen gevonden in deze tekst.</p>
                    ) : (
                      activeAnchorsFromHere.map(({ targetId, targetTitle, phrase }) => (
                        <div key={targetId} className="flex items-center gap-2 bg-white border border-green-200 rounded px-2 py-1.5">
                          <CheckCircle size={10} className="text-green-600 flex-shrink-0" />
                          <span className="text-xs text-gray-700 font-medium flex-1 min-w-0 truncate">{targetTitle}</span>
                          <span className="text-[10px] text-green-700 bg-green-50 border border-green-200 rounded px-1.5 py-0.5 italic truncate max-w-[180px]">&ldquo;{phrase}&rdquo;</span>
                          <button
                            type="button"
                            onClick={async () => { await removeAnchorPhrase({ targetId: targetId as Id<"blogPosts">, phrase }); }}
                            className="text-red-400 hover:text-red-600 leading-none flex-shrink-0"
                          >×</button>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-primary-800">Suggesties voor nieuwe links</p>
                    <button
                      type="button"
                      disabled={scanLoading}
                      onClick={async () => {
                        setScanLoading(true);
                        setScanSentences(null);
                        setSelectedPhrases({});
                        setSavedSlugs(new Set());
                        try {
                          const results = await convex.query(api.blogPosts.scanSentencesForLinks, {
                            adminToken: adminToken ?? "",
                            content: form.content,
                            pillarSlug: form.pillarSlug || undefined,
                            excludeSlug: form.slug,
                          });
                          setScanSentences(results as any[]);
                          // Auto-selecteer de beste suggestie per artikel zodat je meteen kunt opslaan
                          const autoSelected: Record<string, string> = {};
                          for (const r of results as any[]) {
                            const best = r.sentences.find((s: any) => s.suggestedAnchor && !s.claimedBy);
                            if (best?.suggestedAnchor) autoSelected[r.targetSlug] = best.suggestedAnchor;
                          }
                          setSelectedPhrases(autoSelected);
                        } finally {
                          setScanLoading(false);
                        }
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 transition-colors"
                    >
                      <Search size={12} />
                      {scanLoading ? "Scannen..." : "Scan tekst"}
                    </button>
                  </div>

                  {scanSentences !== null && (
                    scanSentences.length === 0 ? (
                      <p className="text-xs text-gray-500 italic">Geen relevante zinnen gevonden in je tekst.</p>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-xs text-gray-500">{scanSentences.length} artikel{scanSentences.length !== 1 ? "en" : ""} gevonden — de zinnen hieronder komen uit <em>dit</em> artikel. Paars = voorgestelde ankerzin, groen = al actief.</p>
                        {(() => {
                          const noLinks = scanSentences.filter((r: any) => r.incomingLinkCount === 0);
                          const fewLinks = scanSentences.filter((r: any) => r.incomingLinkCount === 1);
                          const moreLinks = scanSentences.filter((r: any) => r.incomingLinkCount >= 2);

                          const renderCard = (r: any) => {
                            const isAnchorFull = r.existingAnchors.length >= 4;
                            const isFull = isAnchorFull && r.incomingLinkCount >= 2;
                            const badgeColor = r.incomingLinkCount === 0 ? "bg-red-100 text-red-600" : r.incomingLinkCount === 1 ? "bg-amber-100 text-amber-600" : "bg-green-100 text-green-600";
                            const phrase = selectedPhrases[r.targetSlug] ?? "";
                            const saved = savedSlugs.has(r.targetSlug);

                            const highlightInSentence = (text: string, anchors: string[], selected: string) => {
                              type Sp = { start: number; end: number; kind: "anchor" | "selected" };
                              const spans: Sp[] = [];
                              for (const anchor of anchors) {
                                const idx = text.toLowerCase().indexOf(anchor.toLowerCase());
                                if (idx !== -1) spans.push({ start: idx, end: idx + anchor.length, kind: "anchor" });
                              }
                              if (selected) {
                                const idx = text.toLowerCase().indexOf(selected.toLowerCase());
                                if (idx !== -1) spans.push({ start: idx, end: idx + selected.length, kind: "selected" });
                              }
                              if (!spans.length) return text;
                              spans.sort((a, b) => a.start - b.start);
                              const parts: React.ReactNode[] = [];
                              let pos = 0;
                              for (const sp of spans) {
                                if (sp.start < pos) continue;
                                if (sp.start > pos) parts.push(text.slice(pos, sp.start));
                                const content = text.slice(sp.start, sp.end);
                                parts.push(sp.kind === "anchor"
                                  ? <mark key={sp.start} className="bg-green-100 text-green-800 rounded-sm px-0.5 not-italic font-medium">{content}</mark>
                                  : <mark key={sp.start} className="bg-violet-100 text-violet-800 rounded-sm px-0.5 not-italic font-medium">{content}</mark>
                                );
                                pos = sp.end;
                              }
                              if (pos < text.length) parts.push(text.slice(pos));
                              return parts.length === 1 && typeof parts[0] === "string" ? parts[0] : <>{parts}</>;
                            };

                            return (
                              <div key={r.targetSlug} className={`border rounded-lg p-3 space-y-2 ${isFull ? "border-gray-100 bg-gray-50 opacity-60" : "border-gray-200"}`}>
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-sm font-semibold text-gray-800 leading-snug">{r.targetTitle}</span>
                                    {r.viewCount >= 50 && (
                                      <span className="text-[10px] text-rose-600 bg-rose-50 border border-rose-200 rounded px-1 py-0.5">
                                        🔥 {r.viewCount} views
                                      </span>
                                    )}
                                    {r.isConceptTarget && (
                                      <span className="text-[10px] text-orange-600 bg-orange-50 border border-orange-200 rounded px-1 py-0.5">concept</span>
                                    )}
                                    {isAnchorFull && (
                                      <span className="text-[10px] text-gray-500 bg-gray-100 border border-gray-200 rounded px-1 py-0.5">vol (4/4)</span>
                                    )}
                                  </div>
                                  <span className={`text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center flex-shrink-0 ${badgeColor}`}>{r.incomingLinkCount}</span>
                                </div>

                                {r.existingAnchors.length > 0 && (
                                  <div className="flex flex-wrap gap-1">
                                    {r.existingAnchors.map((anchor: string) => (
                                      <span key={anchor} className="inline-flex items-center gap-1 text-[10px] text-green-700 bg-green-50 border border-green-200 rounded px-1.5 py-0.5 max-w-full">
                                        <CheckCircle size={9} className="flex-shrink-0" />
                                        <span className="truncate max-w-[200px]">&ldquo;{anchor}&rdquo;</span>
                                        <button
                                          type="button"
                                          onClick={async () => {
                                            await removeAnchorPhrase({ targetId: r.targetId as Id<"blogPosts">, phrase: anchor });
                                            setScanSentences(prev => prev ? prev.map(x =>
                                              x.targetSlug === r.targetSlug
                                                ? { ...x, existingAnchors: x.existingAnchors.filter((a: string) => a !== anchor) }
                                                : x
                                            ) : null);
                                          }}
                                          className="text-red-400 hover:text-red-600 leading-none flex-shrink-0"
                                        >×</button>
                                      </span>
                                    ))}
                                  </div>
                                )}

                                <p className="text-[10px] text-gray-400 italic">Paars = voorgestelde ankerzin — bevestig of selecteer zelf iets anders{r.existingAnchors.length > 0 ? " · groen = al actief" : ""}</p>

                                {r.sentences.map((s: any, i: number) => (
                                  <div key={i}>
                                    <p
                                      onMouseUp={() => {
                                        if (s.claimedBy) return;
                                        const sel = window.getSelection()?.toString().trim();
                                        if (sel && sel.length >= 4) {
                                          setSelectedPhrases(prev => ({ ...prev, [r.targetSlug]: sel }));
                                          setSavedSlugs(prev => { const next = new Set(prev); next.delete(r.targetSlug); return next; });
                                        }
                                      }}
                                      className={`text-xs leading-relaxed rounded px-2 py-1.5 border transition-colors ${s.claimedBy ? "text-gray-400 bg-gray-50 border-gray-100 cursor-not-allowed select-none" : "text-gray-700 bg-gray-50 cursor-text select-text border-transparent hover:border-gray-200"}`}
                                    >
                                      {highlightInSentence(s.text, r.existingAnchors, phrase)}
                                    </p>
                                    {s.claimedBy && (
                                      <p className="text-[10px] text-gray-400 pl-2 mt-0.5">⚠ al in gebruik voor &ldquo;{s.claimedBy}&rdquo;</p>
                                    )}
                                  </div>
                                ))}

                                {phrase && !saved && !isAnchorFull && (
                                  <div className="flex items-center gap-2 bg-violet-50 border border-violet-200 rounded px-2 py-1.5">
                                    <span className="text-xs text-violet-700 flex-1 min-w-0 italic truncate">&ldquo;{phrase}&rdquo;</span>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        await applyLinks({ suggestions: [{ targetId: r.targetId as Id<"blogPosts">, phrase }] });
                                        setSavedSlugs(prev => new Set([...prev, r.targetSlug]));
                                        // Voeg de nieuwe ankerzin toe aan de kaart zodat de groene chip meteen verschijnt
                                        setScanSentences(prev => prev ? prev.map((x: any) =>
                                          x.targetSlug === r.targetSlug
                                            ? { ...x, existingAnchors: x.existingAnchors.includes(phrase) ? x.existingAnchors : [...x.existingAnchors, phrase] }
                                            : x
                                        ) : null);
                                      }}
                                      className="text-[10px] bg-green-600 text-white rounded px-2 py-0.5 hover:bg-green-700 flex-shrink-0 transition-colors"
                                    >
                                      Opslaan als anker
                                    </button>
                                  </div>
                                )}

                                {saved && (
                                  <p className="text-[10px] text-green-600 flex items-center gap-1">
                                    <CheckCircle size={10} /> Ankerzin opgeslagen
                                  </p>
                                )}
                              </div>
                            );
                          };

                          return (
                            <>
                              {noLinks.length > 0 && (
                                <div className="space-y-2">
                                  <p className="text-[10px] font-semibold text-red-600 uppercase tracking-wide">Nog geen links naar — prioriteit</p>
                                  {noLinks.map(renderCard)}
                                </div>
                              )}
                              {fewLinks.length > 0 && (
                                <div className="space-y-2">
                                  <p className="text-[10px] font-semibold text-amber-600 uppercase tracking-wide">1 link — kan meer</p>
                                  {fewLinks.map(renderCard)}
                                </div>
                              )}
                              {moreLinks.length > 0 && (
                                <div className="space-y-2">
                                  <p className="text-[10px] font-semibold text-green-600 uppercase tracking-wide">Goed bereikt — extra authority</p>
                                  {moreLinks.map(renderCard)}
                                </div>
                              )}
                            </>
                          );
                        })()}
                      </div>
                    )
                  )}
                </div>
              )}

              {/* Cross-pillar: link naar een andere pillar-pagina (bewust, 1x) */}
              {(pillars ?? []).filter((p: any) => p.slug !== form.pillarSlug && p.isLive).length > 0 && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg space-y-2">
                  <p className="text-xs font-medium text-amber-800">Bewust naar een ander thema linken:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(pillars ?? [])
                      .filter((p: any) => p.slug !== form.pillarSlug && p.isLive)
                      .map((p: any) => {
                        const slug = `thema/${p.slug}`;
                        const isActive = form.internalLinks.some(l => l.slug === slug);
                        return (
                          <button key={p._id} type="button"
                            onClick={() => {
                              if (isActive) {
                                setForm(f => ({ ...f, internalLinks: f.internalLinks.map(l => l.slug === slug ? { label: "", slug: "" } : l) }));
                              } else {
                                const emptyIdx = form.internalLinks.findIndex(l => !l.slug.trim());
                                if (emptyIdx === -1) return;
                                setForm(f => ({ ...f, internalLinks: f.internalLinks.map((l, j) => j === emptyIdx ? { label: p.title, slug } : l) }));
                              }
                            }}
                            className={`px-2.5 py-1 text-xs rounded-full border transition-colors ${isActive ? "bg-amber-200 border-amber-400 text-amber-900 font-medium" : "bg-white border-amber-300 text-amber-700 hover:bg-amber-100"}`}>
                            {isActive ? "✓ " : "+ "}{p.title}
                          </button>
                        );
                      })}
                  </div>
                  <p className="text-[11px] text-amber-600">Auto-linking werkt nooit cross-silo — dit is de enige plek voor bewuste kruislinks.</p>
                </div>
              )}

              {/* Handmatige invoer — voor blog slugs of eigen tekst */}
              {form.internalLinks.map((link, i) => {
                const linkedPost = link.slug.trim() && !link.slug.startsWith("thema/")
                  ? (posts ?? []).find((p: any) => p.slug === link.slug.trim())
                  : null;
                const isCrossPillar = linkedPost && form.pillarSlug &&
                  (linkedPost as any).pillarSlug !== form.pillarSlug;
                return (
                  <div key={i} className="space-y-1">
                    <div className="grid grid-cols-2 gap-2">
                      <input type="text" placeholder={`Linktekst ${i + 1}`} value={link.label}
                        onChange={(e) => setForm((f) => ({ ...f, internalLinks: f.internalLinks.map((l, j) => j === i ? { ...l, label: e.target.value } : l) }))}
                        className={inputClass} />
                      <input type="text" placeholder="slug-van-artikel" value={link.slug}
                        onChange={(e) => setForm((f) => ({ ...f, internalLinks: f.internalLinks.map((l, j) => j === i ? { ...l, slug: e.target.value } : l) }))}
                        className={inputClass} />
                    </div>
                    {isCrossPillar && (
                      <p className="text-xs text-amber-600 flex items-center gap-1">
                        ⚠️ Gaat naar pillar "{(linkedPost as any).pillarSlug || "geen pillar"}" — buiten jouw cluster. Bewust?
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Bronnen */}
            <div className="border-t border-primary-100 pt-4">
              <label className={labelSmClass}>
                Bronnen <span className="text-gray-400">(één per regel — worden cursief onderaan het artikel getoond)</span>
              </label>
              <textarea
                placeholder={"NRC, 12 jan 2025 — Rouw na verlies\nhttps://voorbeeld.nl/bron"}
                value={form.sources}
                onChange={set("sources")}
                rows={3}
                className={inputClass}
              />
            </div>

            {/* Publicatiedatum + live */}
            <div className="grid grid-cols-2 gap-4 items-end border-t border-primary-100 pt-4">
              <div>
                <label className={labelClass}>Publicatiedatum</label>
                <input type="date" value={form.publishedAt} onChange={set("publishedAt")} className={inputClass} />
                <p className="text-xs text-gray-400 mt-0.5">Toekomstige datum = ingepland, nog niet zichtbaar</p>
              </div>
              <label className={`flex items-center gap-3 px-3 py-2.5 rounded-lg border transition-colors ${form.archived ? "bg-slate-100 border-slate-300 opacity-60 cursor-not-allowed" : form.isLive ? "bg-green-50 border-green-200 cursor-pointer" : "bg-amber-50 border-amber-300 cursor-pointer"}`}>
                <input type="checkbox" checked={form.isLive} disabled={form.archived} onChange={(e) => setForm((f) => ({ ...f, isLive: e.target.checked }))}
                  className="rounded border-primary-300 text-primary-600 w-4 h-4" />
                <div>
                  <span className={`text-sm font-semibold ${form.isLive ? "text-green-800" : "text-amber-800"}`}>
                    {form.isLive ? "✓ Live — publiek zichtbaar" : "⚠ Concept — nog niet publiek"}
                  </span>
                  {!form.isLive && !form.archived && <p className="text-xs text-amber-700 mt-0.5">Vink aan om het artikel te publiceren.</p>}
                  {form.archived && <p className="text-xs text-slate-500 mt-0.5">Gearchiveerd: eerst uit archief halen om te publiceren.</p>}
                </div>
              </label>
              <label className={`flex items-center gap-3 cursor-pointer px-3 py-2.5 rounded-lg border transition-colors ${form.archived ? "bg-slate-200 border-slate-300" : "bg-stone-50 border-stone-200"}`}>
                <input type="checkbox" checked={form.archived} onChange={(e) => setForm((f) => ({ ...f, archived: e.target.checked, isLive: e.target.checked ? false : f.isLive }))}
                  className="rounded border-primary-300 text-primary-600 w-4 h-4" />
                <div>
                  <span className={`text-sm font-semibold ${form.archived ? "text-slate-700" : "text-gray-600"}`}>Archief</span>
                  <p className="text-xs text-gray-500 mt-0.5">Offline halen maar bewaren. Zet een redirect voor de oude URL.</p>
                </div>
              </label>
              <label className={`flex items-center gap-3 cursor-pointer px-3 py-2.5 rounded-lg border transition-colors ${form.noindex ? "bg-red-50 border-red-200" : "bg-stone-50 border-stone-200"}`}>
                <input type="checkbox" checked={form.noindex} onChange={(e) => setForm((f) => ({ ...f, noindex: e.target.checked }))}
                  className="rounded border-primary-300 text-primary-600 w-4 h-4" />
                <div>
                  <span className={`text-sm font-semibold ${form.noindex ? "text-red-800" : "text-stone-600"}`}>
                    {form.noindex ? "Verborgen voor Google (noindex)" : "Indexeerbaar door Google"}
                  </span>
                  <p className="text-xs text-stone-500 mt-0.5">Vink aan om dit artikel uit Google te houden.</p>
                </div>
              </label>
            </div>

            <div className="flex flex-wrap gap-2 pt-3 pb-3 sticky bottom-0 z-10 -mx-6 px-6 bg-white/95 backdrop-blur border-t border-primary-100">
              <button type="button" onClick={handleSave} disabled={saving || !form.slug.trim() || !form.title.trim() || !form.content.trim()}
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50">
                <Save size={18} />
                {saving ? "Bezig…" : saveSuccess ? "✓ Opgeslagen" : "Opslaan"}
              </button>
              {editingId && (() => {
                const isSynced = (posts ?? []).find((p: any) => p._id === editingId)?.kbSynced ?? false;
                return (
                  <button type="button"
                    disabled={syncingForm}
                    onClick={async () => {
                      setSyncingForm(true);
                      try {
                        await syncKb({ id: editingId });
                      } finally {
                        setSyncingForm(false);
                      }
                    }}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 ${
                      isSynced
                        ? "bg-green-100 border border-green-300 text-green-700 hover:bg-green-200"
                        : "border border-blue-300 text-blue-700 hover:bg-blue-50"
                    }`}>
                    {syncingForm ? <RefreshCw size={17} className="animate-spin" /> : <BookOpen size={17} />}
                    {syncingForm ? "Bezig…" : isSynced ? "✓ In kennisbank" : "Toevoegen aan kennisbank"}
                  </button>
                );
              })()}
              <button type="button" onClick={resetForm}
                className="inline-flex items-center gap-2 px-4 py-2 border border-primary-200 rounded-lg text-sm font-medium hover:bg-primary-50">
                <X size={18} />
                Annuleren
              </button>
            </div>
          </div>
        )}

        {!showForm && (
          <>
            {posts === undefined ? (
              <div className="py-8 text-center text-primary-600">Laden…</div>
            ) : posts.length === 0 ? (
              <p className="text-sm text-gray-500 py-4">Nog geen artikelen. Klik op "Voorbeeldartikel laden" om te starten.</p>
            ) : (
              <>
                {/* Zoekbalk */}
                <div className="relative mb-3">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setListPage(0); }}
                    placeholder="Zoek op titel, slug, keyword of tag…"
                    className="w-full text-sm border border-gray-200 rounded-lg pl-9 pr-9 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-primary-300"
                  />
                  {search && (
                    <button
                      onClick={() => { setSearch(""); setListPage(0); }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
                      title="Zoekopdracht wissen"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>

                {/* Status-tabs */}
                <div className="flex items-center gap-1.5 mb-3 flex-wrap">
                  {([
                    { key: "all", label: "Alle", count: statusCounts.all },
                    { key: "live", label: "Live", count: statusCounts.live },
                    { key: "concept", label: "Concept", count: statusCounts.concept },
                    { key: "archief", label: "Archief", count: statusCounts.archief },
                    { key: "redirect", label: "Redirect", count: statusCounts.redirect },
                  ] as const).map((t) => (
                    <button
                      key={t.key}
                      onClick={() => { setFilterStatus(t.key); setListPage(0); }}
                      className={`text-sm px-3 py-1.5 rounded-lg border transition-colors ${filterStatus === t.key ? "bg-primary-600 text-white border-primary-600" : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"}`}
                    >
                      {t.label} <span className={filterStatus === t.key ? "text-white/70" : "text-gray-400"}>{t.count}</span>
                    </button>
                  ))}
                </div>

                {/* Pillar filter */}
                <div className="flex items-center gap-3 mb-3">
                  <select
                    value={filterPillar}
                    onChange={(e) => { setFilterPillar(e.target.value); setListPage(0); }}
                    className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-primary-300"
                  >
                    <option value="all">Alle pillars</option>
                    <option value="">Geen pillar</option>
                    {(pillars ?? []).map((p: any) => (
                      <option key={p.slug} value={p.slug}>{p.title}</option>
                    ))}
                  </select>
                  <span className="text-sm text-gray-400">{sortedPosts.length} artikelen</span>
                </div>

                <ul className="space-y-3">
                  {pagedPosts.map((post: any) => {
                    const pillarTitle = (pillars ?? []).find((p: any) => p.slug === post.pillarSlug)?.title;
                    return (
                      <li key={post._id} className="p-4 rounded-lg border border-primary-200 bg-white hover:bg-primary-50/50">
                        <div className="flex justify-between items-start gap-4">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${post.archived ? "bg-slate-200 text-slate-700" : post.isLive ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600"}`}>
                                {post.archived ? "Archief" : post.isLive ? "Live" : "Concept"}
                              </span>
                              {redirectBySlug.has(post.slug) && (
                                <span className="text-xs px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 inline-flex items-center gap-1" title={`Redirect naar ${redirectBySlug.get(post.slug)}`}>
                                  <Signpost size={11} /> Redirect
                                </span>
                              )}
                              {post.publishedAt && post.publishedAt > Date.now() && (
                                <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                                  Ingepland {new Date(post.publishedAt).toLocaleDateString("nl-NL")}
                                </span>
                              )}
                              {post.kbSynced && (
                                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">KB ✓</span>
                              )}
                              {post.seoOptimizedAt && (
                                <span
                                  className="text-xs px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 inline-flex items-center gap-1"
                                  title={post.seoNote || "SEO-ronde uitgevoerd"}
                                >
                                  <Search size={11} /> SEO ✓ {new Date(post.seoOptimizedAt).toLocaleDateString("nl-NL", { day: "numeric", month: "short" })}
                                </span>
                              )}
                              {(() => {
                                const inlineTotal = countManualInlineLinks(post.content || "") + countAutoInlineLinks(post, posts as any[]);
                                if (inlineTotal === 0) return (
                                  <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700 inline-flex items-center gap-1" title="Geen enkele interne link in de lopende tekst">
                                    <LinkIcon size={11} /> 0 links in tekst
                                  </span>
                                );
                                if (inlineTotal === 1) return (
                                  <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 inline-flex items-center gap-1" title="Maar 1 interne link in de lopende tekst — kan meer">
                                    <LinkIcon size={11} /> 1 link in tekst
                                  </span>
                                );
                                return null;
                              })()}
                              {pillarTitle && (
                                <span className="text-xs px-2 py-0.5 rounded-full bg-primary-50 text-primary-700 border border-primary-200">
                                  {pillarTitle}
                                </span>
                              )}
                            </div>
                            <h3 className="font-medium text-primary-900 line-clamp-1">{post.title}</h3>
                            {post.tags?.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {post.tags.map((tag: string) => (
                                  <span key={tag} className="text-[10px] px-1.5 py-0.5 bg-primary-50 text-primary-600 rounded-full">{tag}</span>
                                ))}
                              </div>
                            )}
                            {post.excerpt && <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{post.excerpt}</p>}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {!post.kbSynced && (
                              <button type="button" onClick={() => handleSync(post._id)} disabled={syncing === post._id}
                                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg" title="Synchroniseer naar kennisbank">
                                {syncing === post._id ? <RefreshCw size={17} className="animate-spin" /> : <BookOpen size={17} />}
                              </button>
                            )}
                            {syncDone === post._id && <span className="text-xs text-green-600">✓ Gesynchroniseerd</span>}
                            {post.isLive ? (
                              <a href={`/blog/${post.slug}`} target="_blank" rel="noopener noreferrer"
                                className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg" title="Bekijk artikel">
                                <ExternalLink size={17} />
                              </a>
                            ) : (
                              <a href={`/blog/${post.slug}/preview?token=${previewSecret}`} target="_blank" rel="noopener noreferrer"
                                className="p-2 text-amber-500 hover:bg-amber-50 rounded-lg" title="Bekijk concept">
                                <ExternalLink size={17} />
                              </a>
                            )}
                            <a
                              href={`/admin/blog?edit=${post._id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-2 text-primary-600 hover:bg-primary-100 rounded-lg"
                              title="Bewerk artikel (nieuw tabblad)"
                            >
                              <Edit size={17} />
                            </a>
                            {post.archived ? (
                              <button type="button" onClick={() => updatePost({ id: post._id, archived: false })}
                                className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg" title="Uit archief halen (weer als concept)">
                                <ArchiveRestore size={17} />
                              </button>
                            ) : (
                              <button type="button" onClick={() => { if (confirm("Artikel archiveren? Het wordt offline gehaald maar blijft bewaard.")) updatePost({ id: post._id, archived: true, isLive: false }); }}
                                className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg" title="Archiveren (offline, blijft bewaard)">
                                <Archive size={17} />
                              </button>
                            )}
                            <button type="button" onClick={() => { if (confirm("Artikel verwijderen?")) removePost({ id: post._id }); }}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg">
                              <Trash2 size={17} />
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {/* Paginering */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-4">
                    <button
                      onClick={() => setListPage((p) => Math.max(0, p - 1))}
                      disabled={listPage === 0}
                      className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40"
                    >
                      ← Vorige
                    </button>
                    <span className="text-sm text-gray-500">
                      {listPage + 1} / {totalPages}
                    </span>
                    <button
                      onClick={() => setListPage((p) => Math.min(totalPages - 1, p + 1))}
                      disabled={listPage >= totalPages - 1}
                      className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40"
                    >
                      Volgende →
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
