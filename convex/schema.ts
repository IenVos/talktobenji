import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "./authSchema";
import { rustigeContentValidator } from "./checkoutValidators";

export default defineSchema({
  ...authTables,

  // E-mail/wachtwoord voor in-app inloggen (gekoppeld aan users)
  credentials: defineTable({
    userId: v.id("users"),
    email: v.string(),
    hashedPassword: v.string(),
    passwordChangedAt: v.optional(v.number()),
    lastActiveAt: v.optional(v.number()),       // Laatste keer ingelogd of gesprek gestart
    deletionWarningSentAt: v.optional(v.number()), // Tijdstip waarschuwingsmail gestuurd
  }).index("email", ["email"]),

  // Bot instellingen (knowledge + rules)
  botSettings: defineTable({
    knowledge: v.string(),
    rules: v.string(),
    updatedAt: v.number(),
  }),


  // Chat sessies
  chatSessions: defineTable({
    userId: v.optional(v.string()),
    userEmail: v.optional(v.string()),
    userName: v.optional(v.string()),
    anonymousId: v.optional(v.string()),
    topic: v.optional(v.string()),
    momentenType: v.optional(v.string()), // geleide-momenten-modus: verliestype (bijv. "scheiding")
    momentenVariant: v.optional(v.string()), // geleide-momenten-variant: "kaartjes" = de kaartjes-flow (test via ?stijl=kaartjes); leeg = de huidige vrije chat
    momentenKaartTot: v.optional(v.number()), // kaartjes-flow: hoogste getoonde moment-kaartje (1..5), voor frontend-gestuurde doorloop (idempotent)
    momentenKaartReacties: v.optional(v.number()), // kaartjes-flow: hoeveel korte reacties Benji al gaf op een moment-antwoord (max 2 per gesprek)
    momentenLaatsteReactieMoment: v.optional(v.number()), // kaartjes-flow: hoogste moment waarop Benji al reageerde (max 1 reactie per moment, zodat ze spreiden)
    status: v.union(
      v.literal("active"),
      v.literal("resolved"),
      v.literal("escalated"),
      v.literal("abandoned"),
      v.literal("reviewed")
    ),
    reviewedAt: v.optional(v.number()), // Tijdstip admin het gesprek heeft beoordeeld
    wasResolved: v.boolean(),
    rating: v.optional(v.number()),
    feedbackComment: v.optional(v.string()),
    summary: v.optional(v.string()),
    summaryEmbedding: v.optional(v.array(v.float64())),
    summarizedAt: v.optional(v.number()), // Tijdstip AI-samenvatting gegenereerd
    adminRapport: v.optional(v.string()), // Kwaliteitsrapport voor beheerder (geen citaten)
    adminRapportAt: v.optional(v.number()), // Tijdstip rapport gegenereerd
    rapportSuggestie: v.optional(v.string()), // Auto-gegenereerde trainingsuggestie (JSON)
    metadata: v.optional(
      v.object({
        browser: v.optional(v.string()),
        device: v.optional(v.string()),
        referrer: v.optional(v.string()),
        language: v.optional(v.string()),
      })
    ),
    startedAt: v.number(),
    endedAt: v.optional(v.number()),
    lastActivityAt: v.number(),
    momentenBriefVerzondenAt: v.optional(v.number()), // geleide momenten: tijdstip dat de persoonlijke brief is verstuurd (idempotent)
  })
    .index("by_user", ["userId"])
    .index("by_status", ["status"])
    .index("by_anonymous", ["anonymousId"])
    .index("by_email", ["userEmail"])
    .vectorIndex("by_summary_embedding", {
      vectorField: "summaryEmbedding",
      dimensions: 1024,
      filterFields: ["userId", "anonymousId"],
    }),

  // Chat berichten
  chatMessages: defineTable({
    sessionId: v.id("chatSessions"),
    role: v.union(v.literal("user"), v.literal("bot")),
    content: v.string(),
    knowledgeBaseId: v.optional(v.id("knowledgeBase")),
    confidenceScore: v.optional(v.number()),
    feedback: v.optional(
      v.union(v.literal("helpful"), v.literal("not_helpful"))
    ),
    feedbackHandled: v.optional(v.boolean()),
    isAiGenerated: v.boolean(),
    generationMetadata: v.optional(
      v.object({
        model: v.optional(v.string()),
        tokensUsed: v.optional(v.number()),
        responseTime: v.optional(v.number()),
        error: v.optional(v.string()),
      })
    ),
    createdAt: v.number(),
  }).index("by_session", ["sessionId"]),

  // Kennisbank (Q&A) - Meertalig (Nederlands + Engels)
  knowledgeBase: defineTable({
    // Nederlandse velden (verplicht)
    question: v.string(),
    answer: v.string(),
    alternativeQuestions: v.optional(v.array(v.string())),
    alternativeAnswers: v.optional(v.array(v.string())),
    // Engelse velden (optioneel - voor meertalige support)
    questionEn: v.optional(v.string()),
    answerEn: v.optional(v.string()),
    alternativeQuestionsEn: v.optional(v.array(v.string())),
    // Gemeenschappelijke velden
    category: v.string(),
    tags: v.array(v.string()),
    priority: v.optional(v.number()),
    isActive: v.boolean(),
    usageCount: v.number(),
    averageRating: v.optional(v.number()),
    createdBy: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
    embedding: v.optional(v.array(v.float64())),
  })
    .index("by_category", ["category"])
    .index("by_active", ["isActive"])
    .index("by_usage", ["usageCount"])
    .vectorIndex("by_embedding", {
      vectorField: "embedding",
      dimensions: 1024,
      filterFields: ["isActive"],
    }),

  // Escalaties
  escalations: defineTable({
    sessionId: v.id("chatSessions"),
    originalQuestion: v.string(),
    reason: v.union(
      v.literal("low_confidence"),
      v.literal("no_match"),
      v.literal("user_request"),
      v.literal("complex_issue"),
      v.literal("complaint")
    ),
    priority: v.union(
      v.literal("low"),
      v.literal("medium"),
      v.literal("high"),
      v.literal("urgent")
    ),
    status: v.union(
      v.literal("pending"),
      v.literal("assigned"),
      v.literal("in_progress"),
      v.literal("resolved"),
      v.literal("closed")
    ),
    assignedTo: v.optional(v.string()),
    assignedAt: v.optional(v.number()),
    resolution: v.optional(v.string()),
    agentNotes: v.optional(v.string()),
    shouldAddToKnowledgeBase: v.boolean(),
    resolvedAt: v.optional(v.number()),
    createdAt: v.number(),
  }).index("by_status", ["status", "priority"]),

  // Gebruikersfeedback
  userFeedback: defineTable({
    sessionId: v.optional(v.id("chatSessions")),
    userId: v.optional(v.string()),
    feedbackType: v.union(
      v.literal("bug"),
      v.literal("suggestion"),
      v.literal("compliment"),
      v.literal("complaint"),
      v.literal("feature_request")
    ),
    comment: v.string(),
    rating: v.optional(v.number()),
    userEmail: v.optional(v.string()),
    imageStorageId: v.optional(v.id("_storage")),
    status: v.union(
      v.literal("new"),
      v.literal("reviewed"),
      v.literal("implemented"),
      v.literal("declined")
    ),
    adminResponse: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_type", ["feedbackType"])
    .index("by_status", ["status"]),

  // A/B test: welke opener leidt tot doorpraten
  openerTests: defineTable({
    conversationId: v.id("chatSessions"),
    topic: v.union(
      v.literal("verlies"),
      v.literal("verdriet"),
      v.literal("huisdier"),
      v.literal("hulp"),
      v.literal("gewoon"),
      v.literal("alleen"),
      v.literal("slaap")
    ),
    openerVariant: v.union(v.literal(1), v.literal(2), v.literal(3)),
    userContinued: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_conversation", ["conversationId"])
    .index("by_topic", ["topic"]),

  // Bronnen (RAG): PDF's, URL's, handleidingen voor extra context
  sources: defineTable({
    title: v.string(),
    type: v.union(v.literal("url"), v.literal("pdf")),
    url: v.optional(v.string()),
    storageId: v.optional(v.id("_storage")),
    extractedText: v.string(),
    isActive: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_active", ["isActive"])
    .index("by_type", ["type"]),

  // Vragen waar de AI geen antwoord op had (voor Knowledge Base-aanvulling)
  unansweredQuestions: defineTable({
    userQuestion: v.string(),
    sessionId: v.id("chatSessions"),
    createdAt: v.number(),
  })
    .index("by_created", ["createdAt"]),

  // Gebruikersvoorkeuren (per userId, voor personalisatie)
  userPreferences: defineTable({
    userId: v.string(),
    userContext: v.optional(v.string()), // Achtergrond/verhaal van gebruiker voor Benji
    accentColor: v.optional(v.string()),
    backgroundImageStorageId: v.optional(v.id("_storage")),
    profileImageStorageId: v.optional(v.id("_storage")),
    accentColorChangedAt: v.optional(v.number()),
    backgroundImageChangedAt: v.optional(v.number()),
    lastSeenNotificationsAt: v.optional(v.number()),
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),

  // Gebruiker abonnementen
  userSubscriptions: defineTable({
    userId: v.string(),
    email: v.string(), // Voor admin override check
    subscriptionType: v.string(), // bijv. "free", "trial", "niet_alleen", "er_zijn", "troostende_woorden"
    billingPeriod: v.optional(v.union(v.literal("monthly"), v.literal("quarterly"), v.literal("half_yearly"), v.literal("yearly"))),
    status: v.union(
      v.literal("active"),
      v.literal("cancelled"),
      v.literal("expired")
    ),
    startedAt: v.number(),
    expiresAt: v.optional(v.number()),
    cancelledAt: v.optional(v.number()),
    pricePaid: v.optional(v.number()), // Werkelijk betaald bedrag in euro's
    paymentProvider: v.optional(v.string()), // "mollie", "stripe", etc.
    externalSubscriptionId: v.optional(v.string()),
    // Herkomst van deze toegang, bijv. "eh" (Even Houvast-trial via één-klik-link).
    // Gebruikt om gerichte trial-reminders/popup te onderdrukken en gebruik te meten.
    bron: v.optional(v.string()),
    // Los Benji-toegangsvenster, los van het abonnementstype. Bijv. 30 dagen Benji
    // cadeau na aankoop van Niet Alleen. Zolang deze datum in de toekomst ligt, krijgt
    // de gebruiker het volledige Benji-pakket; daarna vervalt het vanzelf (datumcheck).
    benjiExpiresAt: v.optional(v.number()),
    reminderDay5Sent: v.optional(v.boolean()),
    reminderDay7Sent: v.optional(v.boolean()),
    // EH-proef: "morgen stopt je week met Benji"-mail, vastgehangen aan de eigen
    // proefklok (dag voor afloop), één keer. Los van de generieke day5/day7-reminders.
    proefEindMailSent: v.optional(v.boolean()),
    // Nieuw berichten-model: moment waarop deze gebruiker voor het eerst tegen de
    // gratis grens (~175 berichten) aanliep en de paywall in beeld kreeg. Eén keer
    // gezet; leading indicator voor advertentie-rendement (klik → account → paywall
    // → koop). Zie convex/benjiLimiet.ts.
    paywallBereiktAt: v.optional(v.number()),
    renewalEmail1SentAt: v.optional(v.number()), // 30 dagen voor einde jaar-toegang
    renewalEmail2SentAt: v.optional(v.number()), // 15 dagen voor einde jaar-toegang
    renewalEmail3SentAt: v.optional(v.number()), // laatste dag jaar-toegang
    cancellationReason: v.optional(v.string()),
    cancellationValuable: v.optional(v.string()),
    cancellationWouldRecommend: v.optional(v.string()),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_email", ["email"]),

  // Één-klik login-tokens voor de Even Houvast Benji-proef. De mail bevat een
  // persoonlijke link met dit token; inwisselen maakt (indien nodig) een
  // wachtwoordloos account + 7-daagse trial en logt in. Zie convex/benjiStart.ts.
  benjiStartTokens: defineTable({
    token: v.string(),
    email: v.string(),
    naam: v.optional(v.string()),
    createdAt: v.number(),
    expiresAt: v.number(),        // token vervalt (7 dagen)
    usedAt: v.optional(v.number()), // eerste keer ingewisseld (account + trial aangemaakt)
  })
    .index("by_token", ["token"])
    .index("by_email", ["email"]),

  // Elke keer dat een Benji-link in een mail wordt gezet, loggen we hier één regel.
  // Zo kunnen we per klik terugkijken de hoeveelste tik (1e/2e/3e mail) de klik
  // uitlokte, iets wat het (binnen 7 dagen hergebruikte) token niet kan vertellen.
  benjiLinkVerzonden: defineTable({
    email: v.string(),
    mail: v.string(),        // opvolgmailnummer "1".."6", of "na-afmelding"
    verstuurdOp: v.number(),
  }).index("by_email", ["email"]),

  // Gesprekken teller (voor free tier limiet)
  conversationUsage: defineTable({
    userId: v.string(),
    month: v.string(), // YYYY-MM
    conversationCount: v.number(),
    lastConversationAt: v.number(),
    createdAt: v.number(),
  }).index("by_user_month", ["userId", "month"]),

  // Notities / reflecties (per gebruiker)
  notes: defineTable({
    userId: v.string(),
    title: v.optional(v.string()),
    content: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),

  // Emotie-tracker – dagelijkse stemming (1-5 schaal)
  emotionEntries: defineTable({
    userId: v.string(),
    date: v.string(), // YYYY-MM-DD
    mood: v.number(), // 1-5
    note: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_user_date", ["userId", "date"]),

  // Persoonlijke doelen of wensen
  goals: defineTable({
    userId: v.string(),
    content: v.string(),
    completed: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),

  // Dagelijkse check-in antwoorden (legacy, voor migratie)
  checkInAnswers: defineTable({
    userId: v.string(),
    date: v.string(), // YYYY-MM-DD
    questionKey: v.union(
      v.literal("hoe_voel"),
      v.literal("wat_hielp"),
      v.literal("waar_dankbaar")
    ),
    answer: v.string(),
    createdAt: v.number(),
  }).index("by_user_date", ["userId", "date"]),

  // Check-in entries – meerdere per dag, met datum en tijd
  checkInEntries: defineTable({
    userId: v.string(),
    hoe_voel: v.string(),
    wat_hielp: v.string(),
    waar_dankbaar: v.string(),
    createdAt: v.number(),
  }).index("by_user", ["userId"]).index("by_user_created", ["userId", "createdAt"]),

  // Inspiratie & troost (admin beheerd, klant zichtbaar)
  inspiratieItems: defineTable({
    title: v.optional(v.string()),
    content: v.optional(v.string()),
    type: v.union(
      v.literal("gedicht"),
      v.literal("citaat"),
      v.literal("tekst"),
      v.literal("overig"),
      v.literal("pdf")
    ),
    order: v.number(),
    isActive: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
    // PDF/ebook: PDF-bestand + coverafbeelding
    pdfStorageId: v.optional(v.id("_storage")),
    imageStorageId: v.optional(v.id("_storage")),
    // Drip: datum (ms) vanaf wanneer item zichtbaar wordt; null/afwezig = direct zichtbaar
    publishFrom: v.optional(v.union(v.number(), v.null())),
    // Prijs in centen; null/afwezig = geen Koop-knop
    priceCents: v.optional(v.union(v.number(), v.null())),
  })
    .index("by_active_order", ["isActive", "order"]),

  // Handreikingen (admin beheerd, klant zichtbaar)
  handreikingenItems: defineTable({
    title: v.optional(v.string()),
    content: v.optional(v.string()),
    order: v.number(),
    isActive: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
    // PDF/ebook: PDF-bestand + coverafbeelding
    pdfStorageId: v.optional(v.id("_storage")),
    imageStorageId: v.optional(v.id("_storage")),
    // Drip: datum (ms) vanaf wanneer item zichtbaar wordt; null/afwezig = direct zichtbaar
    publishFrom: v.optional(v.union(v.number(), v.null())),
    // Prijs in centen; null/afwezig = geen Koop-knop
    priceCents: v.optional(v.union(v.number(), v.null())),
    // Oefening slug: koppelt kaart aan geleide oefening (bijv. "brief")
    exerciseSlug: v.optional(v.string()),
    // Knoptekst voor de oefening-knop (standaard "Begin oefening")
    exerciseButtonLabel: v.optional(v.string()),
    // Icoonnaam (lucide-react) voor de kaart; bijv. "pencil", "waves", "heart"
    icon: v.optional(v.string()),
    // Gratis voor iedereen (geen abonnement nodig); standaard false = alleen Alles in 1
    isFree: v.optional(v.boolean()),
  })
    .index("by_active_order", ["isActive", "order"]),

  // Iets voor onderweg (admin beheerd, klant zichtbaar)
  onderwegItems: defineTable({
    title: v.optional(v.string()),
    content: v.optional(v.string()),
    order: v.number(),
    isActive: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
    // Afbeelding
    imageStorageId: v.optional(v.id("_storage")),
    // Drip: datum (ms) vanaf wanneer item zichtbaar wordt; null/afwezig = direct zichtbaar
    publishFrom: v.optional(v.union(v.number(), v.null())),
    // Prijs in centen; null/afwezig = geen prijs
    priceCents: v.optional(v.union(v.number(), v.null())),
    // Betaallink (URL naar betalingspagina)
    paymentUrl: v.optional(v.union(v.string(), v.null())),
    // Tekst op de bestelknop (standaard "Bestellen")
    buttonLabel: v.optional(v.union(v.string(), v.null())),
    // Toon ook op de publieke 'Voor jou' pagina
    toonOpVoorJou: v.optional(v.boolean()),
    // Icoontje (lucide icon name, bijv. "heart")
    icon: v.optional(v.string()),
  })
    .index("by_active_order", ["isActive", "order"]),

  // Herinneringen (schatkist met mooie momenten)
  memories: defineTable({
    userId: v.string(),
    text: v.string(),
    imageStorageId: v.optional(v.id("_storage")),
    emotion: v.optional(v.string()),
    memoryDate: v.optional(v.string()), // YYYY-MM-DD
    source: v.optional(v.union(v.literal("manual"), v.literal("chat"), v.literal("handreikingen"), v.literal("inspiratie"))),
    // Optionele kaarttitel (voor handreikingen en inspiratie)
    title: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_created", ["userId", "createdAt"]),

  // Wachtwoord reset tokens
  passwordResetTokens: defineTable({
    userId: v.id("users"),
    token: v.string(),
    expiresAt: v.number(),
  }).index("by_token", ["token"]),

  // E-mail verificatie OTP tokens
  emailVerificationTokens: defineTable({
    userId: v.id("users"),
    email: v.string(),
    hashedOtp: v.string(),
    expiresAt: v.number(),
  }).index("by_email", ["email"]),

  // Push notificatie subscriptions
  pushSubscriptions: defineTable({
    userId: v.string(),
    endpoint: v.string(),
    p256dh: v.string(),
    auth: v.string(),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_endpoint", ["endpoint"]),

  // Push notificaties (verstuurde berichten)
  pushNotifications: defineTable({
    title: v.string(),
    body: v.string(),
    url: v.optional(v.string()),
    sentBy: v.string(), // "admin"
    sentAt: v.number(),
    recipientCount: v.number(),
    recipients: v.optional(v.array(v.string())), // userIds die deze notificatie ontvingen
  })
    .index("by_sent", ["sentAt"]),

  // Support FAQ (account-vragen, beheerbaar via admin)
  supportFaq: defineTable({
    question: v.string(),
    answer: v.string(),
    category: v.string(), // "account" | "abonnement" | "gebruik" | "technisch" | "privacy"
    order: v.number(),
    isActive: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_active_order", ["isActive", "order"]),

  // CTA blokken (bewerkbaar via admin, gebruikt op blog/pillar pagina's)
  ctaBlocks: defineTable({
    key: v.string(),                    // "blog_default", "pillar_default", of eigen naam
    label: v.string(),                  // weergavenaam in admin
    eyebrow: v.optional(v.string()),    // klein label bovenaan, bijv. "Talk To Benji"
    title: v.string(),                  // grote koptekst
    body: v.string(),                   // alinea tekst
    buttonText: v.string(),             // knoptekst
    footnote: v.optional(v.string()),   // kleine tekst onder de knop
    showImage: v.boolean(),             // toon app-screenshot
    imageStorageId: v.optional(v.id("_storage")), // eigen afbeelding (overschrijft app-screenshot)
    bgColor: v.optional(v.string()),    // achtergrondkleur hex, bijv. "#f5f0eb"
    borderColor: v.optional(v.string()), // randkleur hex, leeg = geen rand
    buttonColor: v.optional(v.string()), // knopkleur hex, bijv. "#6d84a8"
    buttonUrl: v.optional(v.string()),   // URL waar de knop naar linkt, bijv. "/lp/niet-alleen"
    // Alleen voor de Er Zijn-boekje-kaart (key "er-zijn"): extra velden die de
    // speciale kaart-opmaak vult. Genegeerd door de standaard CTA-blokken.
    subtitle: v.optional(v.string()),    // subtitel onder de titel
    bullets: v.optional(v.array(v.string())), // opsommingspunten in de kaart
    updatedAt: v.number(),
  }).index("by_key", ["key"]),

  // E-mail templates (bewerkbaar via admin)
  emailTemplates: defineTable({
    key: v.string(),
    subject: v.string(),
    bodyText: v.string(), // platte tekst, \n\n = alinea-scheiding
    aanhef: v.optional(v.string()),
    buttonText: v.optional(v.string()),
    buttonUrl: v.optional(v.string()),
    imageUrl: v.optional(v.string()),     // klikbare afbeelding (bijv. boekje-cover), linkt naar buttonUrl
    imageCaption: v.optional(v.string()), // zacht bijschrift onder de afbeelding
    upsellText: v.optional(v.string()),
    upsellUrl: v.optional(v.string()),
    dagOffset: v.optional(v.number()), // voor de Even Houvast-opvolgmails: dagen na de brief
    // Eerdere onderwerpregels van deze mail. Nodig voor de e-mail-statistieken:
    // mails die al verstuurd zijn houden hun oude onderwerp, en zonder deze
    // geschiedenis vallen ze na een titelwijziging buiten hun eigen mailstroom.
    vorigeOnderwerpen: v.optional(v.array(v.string())),
    updatedAt: v.number(),
  }).index("by_key", ["key"]),

  // Cadeaucodes (gift codes — gegeven via checkout)
  giftCodes: defineTable({
    code: v.string(),                   // bijv. "BENJI-AB12"
    slug: v.string(),                   // product slug
    productName: v.string(),            // voor weergave op inwisselpage
    subscriptionType: v.string(),
    billingPeriod: v.optional(v.union(v.literal("monthly"), v.literal("quarterly"), v.literal("half_yearly"), v.literal("yearly"))),
    accessDays: v.optional(v.number()),
    pricePaid: v.optional(v.number()),
    giverName: v.string(),
    giverEmail: v.string(),
    recipientEmail: v.optional(v.string()),    // ingevuld door gever (optioneel)
    recipientName: v.optional(v.string()),     // naam ontvanger (optioneel, voor begroeting)
    personalMessage: v.optional(v.string()),
    deliveryMethod: v.union(v.literal("direct"), v.literal("manual")),
    status: v.union(v.literal("pending"), v.literal("redeemed")),
    redeemedByEmail: v.optional(v.string()),
    redeemedAt: v.optional(v.number()),
    scheduledSendDate: v.optional(v.number()),    // timestamp: wanneer ontvanger-mail verstuurd moet worden
    recipientEmailSentAt: v.optional(v.number()), // timestamp: wanneer ontvanger-mail daadwerkelijk verstuurd is
    paymentIntentId: v.string(),
    createdAt: v.number(),
  }).index("by_code", ["code"])
    .index("by_payment_intent", ["paymentIntentId"]),

  // Admin sessies (voor admin panel beveiliging)
  adminSessions: defineTable({
    token: v.string(),
    expiresAt: v.number(),
  }).index("by_token", ["token"]),

  // Beveiligingsgebeurtenissen (login pogingen, rate limiting, etc.)
  securityEvents: defineTable({
    type: v.union(
      v.literal("failed_login"),
      v.literal("login_success"),
      v.literal("rate_limited"),
      v.literal("suspicious_activity"),
      v.literal("admin_action")
    ),
    ip: v.string(),
    timestamp: v.number(),
    details: v.optional(v.string()),
    isRead: v.optional(v.boolean()),
    note: v.optional(v.string()),
  })
    .index("by_timestamp", ["timestamp"])
    .index("by_type", ["type"]),

  // Paginabezoeken (website analytics)
  pageViews: defineTable({
    path: v.string(),
    sessionId: v.string(),
    timestamp: v.number(),
    device: v.string(),
    os: v.optional(v.string()), // besturingssysteem: iOS | Android | Windows | macOS | Linux | Overig
    duration: v.optional(v.number()),
    ip: v.optional(v.string()),
    referrer: v.optional(v.string()),
    userAgent: v.optional(v.string()), // ruwe user-agent, voor bot-herkenning
    // Bot-label: true = crawler/scraper (telt NIET mee als echte bezoeker in getStats,
    // maar blijft bewaard voor het "Crawlers / bots"-paneel). undefined/false = mens.
    // Gezet door trackPageView (bekende bot-user-agents) of achteraf door
    // classificeerBots (gedrags-patroon). Wordt NOOIT verwijderd, alleen gelabeld.
    isBot: v.optional(v.boolean()),
  })
    .index("by_timestamp", ["timestamp"])
    .index("by_session_timestamp", ["sessionId", "timestamp"]),

  // Uitgesloten IP-adressen voor analytics
  analyticsExcludedIps: defineTable({
    ip: v.string(),
    label: v.optional(v.string()),
    createdAt: v.number(),
  }),

  analyticsExcludedEmails: defineTable({
    email: v.string(),
    label: v.optional(v.string()),
    createdAt: v.number(),
  }),

  // Koopknop klikken (website analytics)
  buttonClicks: defineTable({
    path: v.string(),
    buttonLabel: v.string(),
    sessionId: v.string(),
    timestamp: v.number(),
    ip: v.optional(v.string()),
  }).index("by_timestamp", ["timestamp"]),

  // Server-side geregistreerd "checkout bereikt"-event (betrouwbaar, niet blokkeerbaar
  // door de browser). Geen IP — alleen vanaf welke LP (source) + sessie voor ontdubbeling.
  checkoutReaches: defineTable({
    source: v.string(),      // pad van de LP waar de bezoeker vandaan kwam, bv. "/lp/je-mist-iemand"
    slug: v.string(),        // checkout-product slug
    sessionId: v.string(),
    timestamp: v.number(),
  })
    .index("by_timestamp", ["timestamp"])
    .index("by_session", ["sessionId"]),

  // Funnel-stappen (waar haken bezoekers af). Eén event per sessie+stap telt;
  // ontdubbeling gebeurt in de query. category: "checkout" | "lp".
  //  - checkout-stappen: "reached" | "details" | "pay_click" | "purchased" (path = product-slug)
  //  - scroll-diepte (zowel lp als checkout): "load" | "scroll_25" | "scroll_50" | "scroll_75" | "scroll_100" (path = pad)
  funnelEvents: defineTable({
    category: v.string(),
    step: v.string(),
    path: v.string(),
    sessionId: v.string(),
    timestamp: v.number(),
    ip: v.optional(v.string()),
    // Herkomst van de bezoeker, bv. "eh-mail" (uit de opvolgreeks). Zonder bron =
    // koud verkeer. Hiermee kan de funnel warm en koud verkeer scheiden.
    bron: v.optional(v.string()),
  })
    .index("by_timestamp", ["timestamp"])
    .index("by_session", ["sessionId"]),

  // Aankomende functies (beheerbaar via admin)
  comingSoonFeatures: defineTable({
    featureId: v.string(),   // slug voor vote-tracking
    iconName: v.string(),    // naam van Lucide icon
    title: v.string(),
    description: v.string(),
    section: v.string(),     // "herinneringen" | "inspiratie" | "handreikingen" | "checkins" | "account"
    order: v.number(),
    isActive: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_section", ["section", "isActive"])
    .index("by_order", ["isActive", "order"]),

  // Feature stemmen (aankomende functies)
  featureVotes: defineTable({
    featureId: v.string(),
    userId: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_feature", ["featureId"])
    .index("by_user_feature", ["userId", "featureId"]),

  // Analytics
  analytics: defineTable({
    date: v.number(),
    stats: v.object({
      totalSessions: v.number(),
      totalMessages: v.number(),
      resolvedSessions: v.number(),
      escalatedSessions: v.number(),
      avgSessionDuration: v.number(),
      avgMessagesPerSession: v.number(),
      avgConfidenceScore: v.number(),
      avgUserSatisfaction: v.optional(v.number()),
      topQuestionsUsed: v.array(v.string()),
    }),
    generatedAt: v.number(),
  }).index("by_date", ["date"]),

  // Niet Alleen — begeleidingsprogramma van 8 weken (mail om de dag)
  nietAlleenProfiles: defineTable({
    userId: v.string(),
    email: v.string(),
    naam: v.string(),
    startDatum: v.number(),
    verliesType: v.optional(v.string()), // "persoon" | "huisdier" | "scheiding" | etc.
    verliesNaam: v.optional(v.string()), // naam van wie/wat er gemist wordt
    // Voorkeurmoment voor de dagelijkse mail. Leeg = "ochtend" (gedrag van vóór deze feature).
    mailVoorkeur: v.optional(v.union(v.literal("ochtend"), v.literal("middag"), v.literal("avond"))),
    profielFoto: v.optional(v.id("_storage")), // profielfoto van de gebruiker
    dagPrompts: v.array(v.object({
      dag: v.number(),
      tekst: v.string(),
      ingevuldOp: v.number(),
    })),
    dagFotos: v.optional(v.array(v.object({
      dag: v.number(),
      storageId: v.id("_storage"),
      uploadedAt: v.number(),
    }))),
    nietAlleenAnker: v.optional(v.object({
      tekst: v.string(),
      opgeslagenOpDag: v.number(),
      opgeslagenOp: v.number(),
    })),
    nietAlleenTerugblik: v.optional(v.array(v.object({
      dag: v.number(),
      tekst: v.string(),
      opgeslagenOp: v.number(),
    }))),
    nietAlleenOefeningGesloten: v.optional(v.array(v.number())),
    laatsteDagMail: v.optional(v.number()), // (verouderd) hoogste verstuurde dagnummer — vervangen door verzondenDagen
    verzondenDagen: v.optional(v.array(v.number())), // logboek: welke dag-nummers zijn écht als dagmail verstuurd
    inhaalWachtrij: v.optional(v.array(v.number())), // dag-nummers die alsnog (gespreid, 1/dag) nagestuurd moeten worden
    inhaalExcuusPending: v.optional(v.boolean()), // zet excuus-regel boven de eerstvolgende inhaalmail
    dag15MailVerzonden: v.optional(v.boolean()),
    dag28MailVerzonden: v.optional(v.boolean()),
    dag30MailVerzonden: v.optional(v.boolean()),
    dag37Verwerkt: v.optional(v.boolean()),
    // Onboarding-vangnet: zolang verliesType nog niet gekozen is, houden we de
    // dagmails vast (start pas als het verlies bekend is) en sturen we hooguit een
    // paar herinneringen. Dit telt hoeveel onboarding-herinneringen al verstuurd zijn.
    onboardingHerinneringen: v.optional(v.number()),
    accountGesloten: v.optional(v.boolean()),
    pendingAddonType: v.optional(v.string()),       // bijv. "benji_access" — activeren bij registratie
    pendingAddonAccessDays: v.optional(v.number()), // bijv. 30
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_email", ["email"]),

  // Niet Alleen — bewerkbare dagelijkse mail-overrides
  nietAlleenDagTemplates: defineTable({
    dag: v.number(),                      // 1-30
    verliesType: v.string(),              // "persoon" | "huisdier" | "scheiding"
    subject: v.string(),
    mailTekst: v.string(),
    vorigeOnderwerpen: v.optional(v.array(v.string())), // zie emailTemplates
    updatedAt: v.number(),
  }).index("by_dag_type", ["dag", "verliesType"]),

  // Niet Alleen — beheerbare lijst van verliestypen (voor dropdown in checkout + email admin)
  verliesTypen: defineTable({
    code: v.string(),   // bijv. "werkloosheid"
    naam: v.string(),   // bijv. "Werkloosheid — verlies van werk"
    createdAt: v.number(),
    keuzePaginaLabel: v.optional(v.string()),   // knoptekst op keuzepagina
    keuzePaginaEmoji: v.optional(v.string()),   // emoji voor knop
    keuzePaginaLpSlug: v.optional(v.string()),  // slug van type-LP, bijv. "niet-alleen-voor-hulp-bij-verlies-van-huisdier"
  }).index("by_code", ["code"]),

  // Landingspagina's (beheerbaar via admin, publiek zichtbaar via /lp/[slug])
  landingPages: defineTable({
    slug: v.string(),           // URL slug, e.g. "niet-alleen-a"
    pageTitle: v.string(),      // Browser tab title
    isLive: v.boolean(),
    // Visuele stijl van de pagina: "standaard" (LandingPageView) of "homepage"
    // (LandingPageHomeView, in de look van de homepagina). Leeg = standaard.
    stijl: v.optional(v.string()),
    // Hero
    heroLabel: v.optional(v.string()),    // small text above h1, e.g. "8 weken begeleiding"
    heroTitle: v.string(),
    heroSubtitle: v.optional(v.string()),
    heroBody: v.optional(v.string()),
    heroVideoUrl: v.optional(v.string()),
    heroImageUrl: v.optional(v.string()),
    ctaText: v.optional(v.string()),
    ctaUrl: v.optional(v.string()),
    ctaColor: v.optional(v.string()),
    ctaPrijsTekst: v.optional(v.string()),   // klein prijs-tekstje onder de knop, in knopkleur
    ctaMicroCopy: v.optional(v.string()),    // micro-copy regel onder het prijs-tekstje
    // Body sections (up to 2 text sections)
    section1Title: v.optional(v.string()),
    section1Text: v.optional(v.string()),
    section1ImageUrl: v.optional(v.string()),
    section2Title: v.optional(v.string()),
    section2Text: v.optional(v.string()),
    section2ImageUrl: v.optional(v.string()),
    // Product image — upload (storageId) of public path
    productImageStorageId: v.optional(v.id("_storage")),
    productImagePath: v.optional(v.string()),
    // Positie van productafbeelding: "after_hero" | "after_section1" | "after_section2" | "after_content" | "after_voor_wie" | "before_final_cta"
    productImagePosition: v.optional(v.string()),
    // Achtergrondafbeelding — upload (storageId) of gebruik standaard achtergrond
    bgImageStorageId: v.optional(v.id("_storage")),
    // "Voor wie" bullets — one item per line
    voorWieBullets: v.optional(v.string()),
    voorWieTitle: v.optional(v.string()),   // Custom title for bullet section, default "Dit is voor jou als..."
    // Reviews JSON: [{"tekst":"...","naam":"...","context":"..."}]
    ervaringenJson: v.optional(v.string()),
    // FAQ JSON: [{"vraag":"...","antwoord":"..."}]
    vragenJson: v.optional(v.string()),
    // "Wie is Ien" section
    wieIsTitle: v.optional(v.string()),
    wieIsText: v.optional(v.string()),
    // Final CTA block
    finalCtaTitle: v.optional(v.string()),
    finalCtaBody: v.optional(v.string()),
    // Sectie-zichtbaarheid
    hideErvaringen: v.optional(v.boolean()),
    hideVragen: v.optional(v.boolean()),
    hideWieIsIen: v.optional(v.boolean()),
    hideMidCta: v.optional(v.boolean()),
    hideWatJeKrijgt: v.optional(v.boolean()),
    hideStickyBar: v.optional(v.boolean()),
    stickyCtaEnabled: v.optional(v.boolean()), // aparte zwevende bestel-CTA-knop (verschijnt na scrollen)
    stickyCtaText: v.optional(v.string()),     // eigen tekst voor de zwevende knop (leeg = hoofd-CTA-tekst)
    stickyCtaColor: v.optional(v.string()),    // eigen kleur voor de zwevende knop (leeg = hoofd-CTA-kleur)
    hideHeader: v.optional(v.boolean()),
    // Categorie en volgorde voor admin-overzicht
    categorie: v.optional(v.string()),
    volgorde: v.optional(v.number()),
    // Footer
    footerText: v.optional(v.string()),
    footerCtaUrl: v.optional(v.string()),
    hideFooterDisclaimer: v.optional(v.boolean()), // verberg de "Benji is geen vervanging..."-regel (bijv. op Even Houvast-LP)
    // Zachte Even Houvast-pop-up bij ~80% scroll (gratis instap i.p.v. volledig programma)
    evenHouvastPopupEnabled: v.optional(v.boolean()),
    evenHouvastPopupTekst: v.optional(v.string()), // eigen pop-uptekst (1e regel = kop, opmaak + [afbeelding:URL] toegestaan)
    evenHouvastPopupKnopTekst: v.optional(v.string()), // eigen knoptekst
    evenHouvastPopupKnopUrl: v.optional(v.string()),   // eigen knop-link (leeg = /even-houvast)
    evenHouvastPopupKnopKleur: v.optional(v.string()), // eigen knopkleur (leeg = #6d84a8)
    // Analytics
    trackAds: v.optional(v.boolean()), // Toon in advertentie-blok in analytics
    // Type-keuzepagina (lpType === "niet_alleen_keuze")
    lpType: v.optional(v.string()),
    typeCtaUrlPersoon: v.optional(v.string()),
    typeCtaUrlHuisdier: v.optional(v.string()),
    typeCtaUrlRelatie: v.optional(v.string()),
    typeCtaUrlEenzaamheid: v.optional(v.string()),
    typeCtaUrlKinderloos: v.optional(v.string()),
    typeButtonLabelPersoon: v.optional(v.string()),
    typeButtonLabelHuisdier: v.optional(v.string()),
    typeButtonLabelRelatie: v.optional(v.string()),
    typeButtonLabelEenzaamheid: v.optional(v.string()),
    typeButtonLabelKinderloos: v.optional(v.string()),
    // Prijsblokken (JSON: [{titel, subtitel, prijs, tekst, aanbevolen, ctaTekst, ctaUrl}])
    pricingBlocksJson: v.optional(v.string()),
    pricingTitel: v.optional(v.string()),
    pricingSubtitel: v.optional(v.string()),
    // Feature slider (JSON: [{afbeelding, video, titel, onderschrift}])
    featureSlidesJson: v.optional(v.string()),
    featureSliderLabel: v.optional(v.string()),
    featureSliderTitel: v.optional(v.string()),
    featureSliderSubtitel: v.optional(v.string()),
    featureSliderPosition: v.optional(v.string()), // "onder_hero" | "na_content" | "na_voor_wie" (default)
    // Sectietitels
    ervaringenTitel: v.optional(v.string()),
    ervaringenSubtitel: v.optional(v.string()),
    faqTitel: v.optional(v.string()),
    faqSubtitel: v.optional(v.string()),
    voorWieSubtitel: v.optional(v.string()),
    // Vrije inhoudsblokken (JSON: [{titel, tekst}])
    contentBlocksJson: v.optional(v.string()),
    // "Wat je krijgt" iconenrij (JSON: [{icon, naam, omschrijving}]) — leeg = standaardrij
    watJeKrijgtJson: v.optional(v.string()),
    watJeKrijgtTitel: v.optional(v.string()),
    // "Verloop"-tijdlijn (infographic): genummerde stappen van wat je kunt verwachten
    verloopTitel: v.optional(v.string()),        // sectietitel, bijv. "Hoe de acht weken eruitzien"
    verloopLabel: v.optional(v.string()),        // klein kopje erboven, bijv. "Hoe het loopt"
    verloopIntro: v.optional(v.string()),        // inleidende zin(nen) onder de titel
    verloopJson: v.optional(v.string()),         // JSON: [{titel, tekst}]
    verloopUitkomstTitel: v.optional(v.string()),// titel van het uitkomst-blok, bijv. "Wat je overhoudt"
    verloopUitkomst: v.optional(v.string()),     // tekst van het uitkomst-blok
    // Scanbare hero-belofte (korte regel onder de titel, **vet** toegestaan)
    heroPromise: v.optional(v.string()),
    // "Je eigen plek"-sectie (wat er in het product/account zit)
    eigenPlekLabel: v.optional(v.string()),
    eigenPlekTitel: v.optional(v.string()),
    eigenPlekIntro: v.optional(v.string()),
    eigenPlekJson: v.optional(v.string()),       // JSON: [{titel, tekst}]
    eigenPlekFoot: v.optional(v.string()),
    // "Document"-sectie (uitkomst: wat je overhoudt)
    documentLabel: v.optional(v.string()),
    documentTitel: v.optional(v.string()),
    documentTekst: v.optional(v.string()),
    // "Wat dit niet is"-sectie (eerlijke afbakening)
    nietLabel: v.optional(v.string()),
    nietTitel: v.optional(v.string()),
    nietJson: v.optional(v.string()),            // JSON: [{titel, tekst}]
    // Keuzepagina hero + keuzemoment
    kpHeroKop1: v.optional(v.string()),       // "Overdag hou je het vol."
    kpHeroKop2: v.optional(v.string()),       // "Maar 's nachts… voelt het zwaarder."
    kpHeroTekst: v.optional(v.string()),      // body tekst, alinea's gescheiden door lege regel
    kpHeroSlotzin: v.optional(v.string()),    // "Je hoeft het niet langer alleen te dragen."
    kpKeuzeLabel1: v.optional(v.string()),    // "Je hoeft het hier niet uit te leggen."
    kpKeuzeLabel2: v.optional(v.string()),    // "Kies gewoon wat het dichtst bij je ligt:"
    // Keuzepagina per-type inhoud (4 types: persoon, huisdier, relatie, kinderloos)
    kpH2Persoon: v.optional(v.string()),      // "Je mist iemand.|En niemand kan dat echt opvangen."
    kpTekstPersoon: v.optional(v.string()),   // body + vetgedrukte slotzin, alinea's via lege regel
    kpCitaatPersoon: v.optional(v.string()),  // tekst in het blauwe citaatblok
    kpVoordelenPersoon: v.optional(v.string()),// voordelen, één per regel
    kpCtaTekstPersoon: v.optional(v.string()),// "Start met Niet Alleen – Verlies Persoon (€49)"
    kpH2Huisdier: v.optional(v.string()),
    kpTekstHuisdier: v.optional(v.string()),
    kpCitaatHuisdier: v.optional(v.string()),
    kpVoordelenHuisdier: v.optional(v.string()),
    kpCtaTekstHuisdier: v.optional(v.string()),
    kpH2Relatie: v.optional(v.string()),
    kpTekstRelatie: v.optional(v.string()),
    kpCitaatRelatie: v.optional(v.string()),
    kpVoordelenRelatie: v.optional(v.string()),
    kpCtaTekstRelatie: v.optional(v.string()),
    kpH2Eenzaamheid: v.optional(v.string()),
    kpTekstEenzaamheid: v.optional(v.string()),
    kpCitaatEenzaamheid: v.optional(v.string()),
    kpVoordelenEenzaamheid: v.optional(v.string()),
    kpCtaTekstEenzaamheid: v.optional(v.string()),
    kpH2Kinderloos: v.optional(v.string()),
    kpTekstKinderloos: v.optional(v.string()),
    kpCitaatKinderloos: v.optional(v.string()),
    kpVoordelenKinderloos: v.optional(v.string()),
    kpCtaTekstKinderloos: v.optional(v.string()),
    // Even Houvast — zwevende knop op deze LP (tussenstap voor wie nog niet koopt)
    houvastKnop: v.optional(v.boolean()),
    houvastType: v.optional(v.string()), // verliestype-code voor ?type= in de houvast-link
    noindex: v.optional(v.boolean()),
    metaDescription: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_slug", ["slug"]).index("by_live", ["isLive"]),

  // Houvast — gratis mini-gids (toegang via magic link token)
  houvasteProfielen: defineTable({
    email: v.string(),
    token: v.string(),
    name: v.optional(v.string()),
    createdAt: v.number(),
    bron: v.optional(v.string()),    // compacte bron-regel (kanaal · pad)
    bronUrl: v.optional(v.string()), // volledige landings-URL
  })
    .index("by_email", ["email"])
    .index("by_token", ["token"]),

  // Even Houvast — bijhouden welke e-mailadressen al een brief kregen (max 1 per adres).
  houvastBrieven: defineTable({
    email: v.string(),
    sentAt: v.number(),
    verliesType: v.optional(v.string()), // voor de opvolgreeks per type (bijv. "huisdier")
    naam: v.optional(v.string()),
    verliesNaam: v.optional(v.string()), // naam van wie/wat gemist wordt (huisdier/persoon), optioneel gedeeld
    bron: v.optional(v.string()),    // compacte bron-regel (kanaal · pad)
    bronUrl: v.optional(v.string()), // volledige landings-URL
  }).index("by_email", ["email"]),

  // Even Houvast opvolgmails — logboek welke mail (1..5) al naar welke lead is gestuurd
  ehOpvolgVerzonden: defineTable({
    email: v.string(),
    mailNummer: v.number(),
    sentAt: v.number(),
  }).index("by_email", ["email"]),

  // Brief-klikker "kom terug"-mail: één keer per adres, na hun eerste Benji-gesprek
  // vanuit de brief. Aparte tabel zodat de opvolgreeks-cijfers zuiver blijven.
  ehBriefKomTerugVerzonden: defineTable({
    email: v.string(),
    verstuurdOp: v.number(),
  }).index("by_email", ["email"]),

  // Even Houvast opvolgmails — afmeldingen (uitschrijvingen uit de reeks)
  ehAfmeldingen: defineTable({
    email: v.string(),
    createdAt: v.number(),
    // Bij welke mail iemand afhaakte: "brief" of het mailnummer uit de opvolgreeks
    // ("1" t/m "6"), plus het verliestype van die reeks. Ontbreekt bij afmeldingen
    // van vóór 14 juli 2026, toen we dit nog niet meestuurden in de afmeldlink.
    mail: v.optional(v.string()),
    verliestype: v.optional(v.string()),
  }).index("by_email", ["email"]),

  // Nieuwsbrief-opt-ins. Mensen die na een aankoop op de bedankt-pagina (of in de
  // checkout) aangaven op de hoogte te willen blijven. Vroeger ging dit naar
  // MailerLite; sinds we dat loslaten bewaren we de toestemming zelf, zodat de
  // maandmail uit het eigen e-mailsysteem deze mensen later kan bereiken.
  nieuwsbriefOptins: defineTable({
    email: v.string(),                 // lowercase
    naam: v.optional(v.string()),
    bron: v.optional(v.string()),      // waar de opt-in vandaan komt (bijv. "bedankt-pagina", "checkout")
    createdAt: v.number(),
  }).index("by_email", ["email"]),

  // ── Eigen e-mailsysteem (evergreen funnel) ─────────────────────────────────
  // Staat volledig los van de Even Houvast-reeks (die blijft op zijn eigen code).
  // Zie PLAN_EVERGREEN_FUNNEL.md. In deze eerste stap worden de tabellen alleen
  // gedefinieerd; er verstuurt nog niets.

  // Een blok: een groepje mails over hetzelfde thema, met een volgnummer en de
  // dag-range waarin het valt. Ook een meetpunt (per blok cijfers) en een
  // pauzeschakelaar.
  funnelBlokken: defineTable({
    naam: v.string(),
    // Welk spoor (welke funnel) dit blok hoort. Leeg = "evergreen" (bestaand
    // gedrag). Zo draait er één motor voor meerdere funnels (evergreen, benji,
    // later na). Een lead krijgt alleen blokken van zijn eigen spoor.
    spoor: v.optional(v.string()),  // "evergreen" (default) | "benji" | ...
    fase: v.optional(v.string()),   // "intensief" | "verdieping" | "aanwezigheid"
    volgorde: v.number(),           // volgorde tussen blokken
    vanDag: v.number(),             // eerste dag van dit blok (t.o.v. instroom = dag 1)
    totDag: v.number(),             // laatste dag van dit blok
    actief: v.boolean(),            // blok aan/uit zonder de rest te raken
    updatedAt: v.number(),
  }).index("by_volgorde", ["volgorde"]),

  // Eén mail in de reeks. Hoort bij een blok, valt op een dagoffset (dag na
  // instroom). Optioneel een variant per verliestype: is er een variant voor het
  // type van de lead, dan die, anders de algemene versie (verliesType leeg).
  funnelMails: defineTable({
    blokId: v.id("funnelBlokken"),
    dagOffset: v.number(),          // dag na instroom (dag 1 = instroomdag)
    subject: v.string(),
    bodyText: v.string(),
    buttonText: v.optional(v.string()),
    buttonUrl: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    imageCaption: v.optional(v.string()),
    verliesType: v.optional(v.string()), // leeg = algemene versie; anders variant
    actief: v.boolean(),            // uit = wordt overgeslagen zonder de reeks te verschuiven
    // Terugkom-conditie: alleen versturen als de lead NIET is teruggekomen in de chat
    // sinds de vorige mail. Gebruikt voor de "we zijn er nog"-mail die je alleen aan
    // niet-reagerende leads wilt sturen. Leeg/false = altijd versturen.
    alleenAlsNietTeruggekomen: v.optional(v.boolean()),
    // "Geen inhaal": timestamp van het moment waarop deze optie is aangezet. Staat
    // dit gezet, dan krijgt alleen een lead die op DAT moment nog vóór dagOffset zat
    // (en alle latere instroom) de mail; wie toen al voorbij dagOffset was, wordt
    // overgeslagen. Voorkomt een inhaal-blast als je een mail/blok (weer) aanzet.
    // Leeg = normale inhaal (laagste nog-niet-verstuurde mail ≤ huidige dag).
    geenInhaalVanaf: v.optional(v.number()),
    // Geen "Verder praten met Benji"-knop in de voettekst van deze mail (voor mails
    // waar die CTA niet past). Leeg/false = standaard wél de knop.
    geenBenjiKnop: v.optional(v.boolean()),
    // P.S.-regels op hun eigen plek in de tekst laten staan i.p.v. ze automatisch
    // onderaan (ná de handtekening) te zetten. Zo kun je bewust iets ná de P.S.
    // plaatsen. Leeg/false = standaard (P.S. onderaan).
    psInTekst: v.optional(v.boolean()),
    updatedAt: v.number(),
  })
    .index("by_blok", ["blokId"])
    .index("by_dagOffset", ["dagOffset"]),

  // Wie zit in de funnel. Eigen dag 1 per lead (ingestroomdOp). Status bepaalt of
  // de reeks loopt, gepauzeerd is (alleen-maandmail), of gestopt (koper/afgemeld).
  funnelLeads: defineTable({
    email: v.string(),              // lowercase
    naam: v.optional(v.string()),
    verliesType: v.optional(v.string()),
    // Op welk spoor (welke funnel) deze lead loopt. Leeg = "evergreen". Wordt
    // automatisch gezet bij instroom en is handmatig te wijzigen in klantbeheer
    // (verplaatsen = verse dag 1 in het nieuwe spoor).
    spoor: v.optional(v.string()),  // "evergreen" (default) | "benji" | ...
    ingestroomdOp: v.number(),      // moment van instroom = basis voor de dagteller
    bron: v.string(),               // "even-houvast" | "benji" | "handmatig" | ...
    status: v.string(),             // "in-backend" | "alleen-maandmail" | "koper" | "afgemeld"
    updatedAt: v.number(),
  })
    .index("by_email", ["email"])
    .index("by_status", ["status"]),

  // Logboek: welke funnelmail is wanneer naar wie gegaan. Voorkomt dubbele mails.
  funnelVerzonden: defineTable({
    email: v.string(),              // lowercase
    mailId: v.id("funnelMails"),
    sentAt: v.number(),
    // true = niet echt verstuurd maar bewust overgeslagen (bijv. terugkom-conditie
    // niet gehaald). Telt wel als "gehad" zodat de lead netjes doorschuift.
    overgeslagen: v.optional(v.boolean()),
  }).index("by_email", ["email"]),

  // Losse tussendoor-mails (o.a. de eenmalige reactivatiemail en de maandmail):
  // opstellen, doelgroep kiezen, testen, gespreid versturen.
  funnelLosseMails: defineTable({
    subject: v.string(),
    bodyText: v.string(),
    buttonText: v.optional(v.string()),
    buttonUrl: v.optional(v.string()),
    imageUrl: v.optional(v.string()),      // afbeelding (cover boven de knop of inline via [afbeelding])
    imageCaption: v.optional(v.string()),  // zacht bijschrift onder de afbeelding
    doelgroep: v.string(),          // bijv. "reactivatie" | "backend-alle" | "type:huisdier"
    status: v.string(),             // "concept" | "bezig" | "verzonden"
    // Gespreid versturen: kleine groepjes met een pauze ertussen, instelbaar.
    batchGrootte: v.optional(v.number()),  // hoeveel mails per ronde (default 25)
    intervalSec: v.optional(v.number()),   // pauze tussen rondes in seconden (default 60)
    gestopt: v.optional(v.boolean()),      // noodrem: volgende ronde stopt
    aantalVerzonden: v.optional(v.number()),
    gestartOp: v.optional(v.number()),
    aantalGepland: v.optional(v.number()),
    verstuurdOp: v.optional(v.number()),
    updatedAt: v.number(),
  }),

  // Losse tussendoor-mails / maandmail: één mail die Ien zelf opstelt en naar een
  // gekozen doelgroep stuurt, nu of ingepland op datum/tijd. Elke mail is een eigen
  // rij (i.t.t. de reactivatie, die één vaste rij in funnelLosseMails heeft).
  losseMails: defineTable({
    subject: v.string(),
    bodyText: v.string(),
    buttonText: v.optional(v.string()),
    buttonUrl: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    imageCaption: v.optional(v.string()),
    doelgroep: v.string(),          // "lijst-incl-rust" | "lijst" | "type:huisdier" | ...
    status: v.string(),             // "concept" | "gepland" | "bezig" | "verzonden"
    naEvergreen: v.optional(v.boolean()), // ontvangers na verzending in de evergreen funnel zetten
    geplandOp: v.optional(v.number()),   // gepland verzendmoment (ms)
    batchGrootte: v.optional(v.number()),
    intervalSec: v.optional(v.number()),
    gestopt: v.optional(v.boolean()),
    aantalVerzonden: v.optional(v.number()),
    gestartOp: v.optional(v.number()),
    verstuurdOp: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_status", ["status"]),

  // Logboek per losse mail: wie kreeg hem. Voorkomt dubbel binnen dezelfde mail.
  losseMailVerzonden: defineTable({
    losseMailId: v.id("losseMails"),
    email: v.string(),
    sentAt: v.number(),
  }).index("by_mail", ["losseMailId"]),

  // Eigen doelgroepen: een naam + een lijst adressen die Ien zelf beheert (o.a. een
  // geïmporteerde groep uit MailerLite). Kiesbaar als doelgroep bij de losse mails.
  mailGroepen: defineTable({
    naam: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  }),
  mailGroepLeden: defineTable({
    groepId: v.id("mailGroepen"),
    email: v.string(),            // lowercase
    naam: v.optional(v.string()),
    verliesType: v.optional(v.string()),
  }).index("by_groep", ["groepId"]).index("by_groep_email", ["groepId", "email"]),

  // Verwerkte Stripe-webhookgebeurtenissen. Stripe kan eenzelfde event meer dan
  // eens afleveren; dit logboek voorkomt dubbele verwerking (dubbele mail/cadeaucode).
  processedStripeEvents: defineTable({
    eventId: v.string(),
    processedAt: v.number(),
  }).index("by_eventId", ["eventId"]),

  // Resend e-mail-events (via webhook). Elke gebeurtenis per verstuurde mail:
  // sent → delivered → opened → clicked (en bounced/complained/delivery_delayed).
  // Alle events van dezelfde mail delen hetzelfde emailId, zodat we per mail de
  // reis kunnen reconstrueren en open-rate/klik-ratio kunnen berekenen in de admin.
  resendEmailEvents: defineTable({
    emailId: v.string(),              // data.email_id (deelt over alle events van één mail)
    type: v.string(),                 // "email.sent" | "email.delivered" | "email.opened" | ...
    subject: v.optional(v.string()),  // onderwerp (voor groepering per mailstroom)
    to: v.optional(v.string()),       // eerste ontvanger (lowercase)
    clickLink: v.optional(v.string()),// aangeklikte link (bij email.clicked)
    // Labels die we bij het versturen meegeven (programma, mailnummer/dag,
    // verliestype). Het verliestype staat niet in de onderwerpregel, dus zonder
    // deze labels kan de admin niet per verliestype uitsplitsen.
    tags: v.optional(v.record(v.string(), v.string())),
    createdAt: v.number(),            // tijdstip van de gebeurtenis (ms)
    svixId: v.string(),               // svix-id header → ontdubbelen van herafleveringen
  })
    .index("by_svixId", ["svixId"])
    .index("by_emailId", ["emailId"])
    .index("by_createdAt", ["createdAt"]),

  // Checkout producten (beheerbaar via admin, publiek via /betalen/[slug])
  checkoutProducts: defineTable({
    slug: v.string(),
    name: v.string(),
    kortNaam: v.optional(v.string()), // Korte naam voor omzetpagina (bijv. "N.A." i.p.v. volledige naam)
    verliesType: v.optional(v.string()), // Als ingesteld → Niet Alleen mailreeks starten na aankoop ("persoon" | "huisdier" | "scheiding")
    description: v.optional(v.string()),
    priceInCents: v.number(),
    stripePriceId: v.optional(v.string()),
    subscriptionType: v.string(), // "alles_in_1" | "niet_alleen" | etc.
    prijsLabel: v.optional(v.string()), // Label bij de prijs op de betaalpagina (leeg = "Eenmalig"). Bijv. "Per jaar".
    buttonText: v.optional(v.string()),
    trustText: v.optional(v.string()), // geruststelling onder de betaalknop (bijv. "Veilig betalen · geen abonnement")
    quoteText: v.optional(v.string()), // geruststellende quote bóven de betaalknop (aanpasbaar per product)
    // Akkoord-regel (AV + privacybeleid) op de checkout — per product te regelen.
    termsCheckboxEnabled: v.optional(v.boolean()), // akkoord-regel tonen (undefined = aan, backwards compat)
    termsShowVoorwaarden: v.optional(v.boolean()), // link naar algemene voorwaarden tonen (undefined = aan)
    termsShowPrivacy: v.optional(v.boolean()),     // link naar privacybeleid tonen (undefined = aan)
    // Nieuwsbrief-inschrijving op de checkout (opt-in vinkje). Aan → koper kan zich
    // inschrijven; bij aanvinken belandt de opt-in via de webhook in nieuwsbriefOptins.
    optInEnabled: v.optional(v.boolean()),
    optInText: v.optional(v.string()),
    // Vast btw-tarief per product (percentage, bijv. 6 voor een e-boek, 25 voor een
    // dienst). Leeg = het land-tarief uit calculateVat. Prijs blijft inclusief.
    btwTariefProcent: v.optional(v.number()),
    herroepingTitle: v.optional(v.string()), // kopje van het herroepingsrecht-vakje
    herroepingText: v.optional(v.string()), // vriendelijke uitleg over herroepingsrecht (mailadres wordt automatisch klikbaar)
    imageStorageId: v.optional(v.id("_storage")),
    isLive: v.boolean(),
    accessDays: v.optional(v.number()), // Aantal dagen toegang na aankoop (bijv. 30, 90, 365)
    // Bevestigingsmail na aankoop (optioneel, beheerbaar via admin)
    followUpEmailSubject: v.optional(v.string()),
    followUpEmailBody: v.optional(v.string()),
    giftEnabled: v.optional(v.boolean()), // Cadeau-optie tonen op checkout
    b2bEnabled: v.optional(v.boolean()), // "Zakelijke aankoop?" tonen op checkout (undefined = aan voor bestaande producten)
    evenHouvastPopupEnabled: v.optional(v.boolean()), // Zachte Even Houvast-pop-up bij ~80% scroll
    evenHouvastPopupTekst: v.optional(v.string()),    // eigen pop-uptekst (1e regel = kop, opmaak + [afbeelding:URL] toegestaan)
    evenHouvastPopupKnopTekst: v.optional(v.string()), // eigen knoptekst
    evenHouvastPopupKnopUrl: v.optional(v.string()),   // eigen knop-link (leeg = /even-houvast)
    evenHouvastPopupKnopKleur: v.optional(v.string()), // eigen knopkleur (leeg = #6d84a8)
    giftVariants: v.optional(v.array(v.object({
      label: v.string(),       // "Maand", "Kwartaal", "Jaar"
      priceInCents: v.number(),
      billingPeriod: v.union(v.literal("monthly"), v.literal("quarterly"), v.literal("half_yearly"), v.literal("yearly")),
      accessDays: v.number(),
    }))),
    // Kassakoopje: optioneel extra product dat de koper kan aanvinken
    addOnEnabled: v.optional(v.boolean()),        // Kassakoopje tonen op checkout
    addOnLabel: v.optional(v.string()),           // bijv. "30 dagen Benji"
    addOnDescription: v.optional(v.string()),     // bijv. "Praat 30 dagen met Benji"
    addOnPriceInCents: v.optional(v.number()),    // bijv. 1000 (€10)
    addOnType: v.optional(v.string()),            // "benji_access" | "" (leeg = geen speciale actie)
    addOnAccessDays: v.optional(v.number()),      // dagen toegang bij benji_access
    // Voordelen (vinkjes): korte voordeel-regels bovenaan de checkout (Calm-stijl)
    benefits: v.optional(v.array(v.string())),
    // Reviews: optionele recensies/testimonials tonen op checkout
    reviews: v.optional(v.array(v.object({
      author: v.string(),
      role: v.optional(v.string()),
      text: v.string(),
      imageStorageId: v.optional(v.id("_storage")), // optionele foto i.p.v. initiaal
    }))),
    // Extra tekstblokken: vrije blokken met optionele titel + inhoud + afbeelding
    extraTextBlocks: v.optional(v.array(v.object({
      title: v.optional(v.string()),
      content: v.string(),
      imageStorageId: v.optional(v.id("_storage")),
    }))),
    // Layout van de checkout: "standaard" (default), "rustig" (verdriet/rouw) of
    // "kaal" (alleen kop + betaalveld, voor de Even Houvast-ervaren-funnel).
    checkoutLayout: v.optional(v.string()),
    // Inhoud voor de rustige layout (alleen gebruikt als checkoutLayout === "rustig")
    rustigeContent: v.optional(rustigeContentValidator),
    // Kop-teksten voor de kale layout ({naam} wordt vervangen door de voornaam,
    // of weggelaten als die er niet is). Leeg = nette defaults.
    kaalKop: v.optional(v.string()),
    kaalSub: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_slug", ["slug"]).index("by_live", ["isLive"]),

  // Homepage FAQ (beheerbaar via admin)
  homepageFaq: defineTable({
    vraag: v.string(),
    antwoord: v.string(),
    linkTekst: v.optional(v.string()),
    linkHref: v.optional(v.string()),
    volgorde: v.number(),
    isActief: v.boolean(),
  }).index("by_volgorde", ["volgorde"]),

  // Pillar pagina's (SEO laag 2 — thematische gezaghebbende pagina's)
  pillars: defineTable({
    slug: v.string(),
    title: v.string(),
    seoTitle: v.optional(v.string()),
    metaDescription: v.optional(v.string()),
    excerpt: v.optional(v.string()),
    content: v.optional(v.string()),
    coverImageStorageId: v.optional(v.id("_storage")),
    faqItems: v.optional(v.array(v.object({ question: v.string(), answer: v.string() }))),
    internalLinks: v.optional(v.array(v.object({ label: v.string(), slug: v.string() }))),
    isLive: v.boolean(),
    kbSynced: v.optional(v.boolean()),
    sources: v.optional(v.string()),
    focusKeyword: v.optional(v.string()),    // Primair zoekwoord
    ctaKey: v.optional(v.string()),          // Welke CTA te tonen, bijv. "blog_default"
    excerptCtaKey: v.optional(v.string()),   // CTA direct onder "In het kort" blok
    anchorPhrases: v.optional(v.array(v.string())), // Zinnen die in andere artikelen automatisch naar deze pillar linken
    featuredSlugs: v.optional(v.array(v.string())), // Geselecteerde artikelen onderaan de pillar pagina (max 5)
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_slug", ["slug"]),

  // Blog artikelen (SEO + AEO + KB-koppeling)
  blogPosts: defineTable({
    slug: v.string(),
    title: v.string(),
    seoTitle: v.optional(v.string()),
    content: v.string(),
    excerpt: v.optional(v.string()),         // Samenvatting — ook naar kennisbank
    metaDescription: v.optional(v.string()), // SEO meta description
    coverImageStorageId: v.optional(v.id("_storage")),
    publishedAt: v.optional(v.number()),     // Kan in de toekomst liggen
    isLive: v.boolean(),
    faqItems: v.optional(v.array(v.object({
      question: v.string(),
      answer: v.string(),
    }))),
    internalLinks: v.optional(v.array(v.object({
      label: v.string(),
      slug: v.string(),
    }))),
    kbSynced: v.optional(v.boolean()),       // FAQ al gesynchroniseerd met kennisbank
    pillarSlug: v.optional(v.string()),      // Koppeling aan pillar pagina
    sources: v.optional(v.string()),         // Bronnen (één per regel)
    focusKeyword: v.optional(v.string()),    // Primair zoekwoord
    ctaKey: v.optional(v.string()),          // Welke CTA te tonen, bijv. "blog_default"
    excerptCtaKey: v.optional(v.string()),   // CTA direct onder "In het kort" blok
    tags: v.optional(v.array(v.string())),   // Inhoudelijke labels, bijv. ["kinderloosheid", "zwangerschap"]
    anchorPhrases: v.optional(v.array(v.string())), // Zinnen die in andere artikelen automatisch naar dit artikel linken
    noindex: v.optional(v.boolean()),
    archived: v.optional(v.boolean()),       // Bewust met pensioen: niet publiek, niet in sitemap, meestal met redirect
    seoNote: v.optional(v.string()),         // Korte notitie: wat is er bij de laatste SEO-ronde aangepast (zichtbaar in admin)
    seoOptimizedAt: v.optional(v.number()),  // Wanneer de laatste SEO-ronde plaatsvond
    changeLog: v.optional(v.array(v.object({ // Automatisch wijzigingslogboek: elke opslag die inhoud wijzigt voegt een regel toe
      at: v.number(),                        // tijdstip van de wijziging (ms)
      fields: v.array(v.string()),           // welke velden zijn veranderd (ruwe veldnamen; admin vertaalt naar NL)
      note: v.optional(v.string()),          // optionele notitie (bijv. de SEO-notitie bij een SEO-ronde)
    }))),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_slug", ["slug"]).index("by_published", ["publishedAt"]).index("by_pillar", ["pillarSlug"]),

  // Benji teasers (interactieve blokken in blog/pillar artikelen)
  benjiTeasers: defineTable({
    type: v.string(),        // unieke sleutel: "reflectie", "herinnering", "emotie", etc.
    label: v.string(),
    intro: v.string(),
    themeKey: v.string(),    // "primary" | "amber" | "teal" | "violet"
    downloadTitel: v.string(),
    bestandsnaam: v.string(),
    vragen: v.array(v.object({ vraag: v.string(), placeholder: v.string() })),
    buttonUrl: v.optional(v.string()),   // URL van de "Praat met Benji" knop
    buttonText: v.optional(v.string()),  // Tekst op de knop
    featureText: v.optional(v.string()), // Tekst onderaan: "Ontdek hoe Benji..."
    updatedAt: v.number(),
  }).index("by_type", ["type"]),

  // Reviews / testimonials (beheerbaar via admin, zichtbaar op homepage)
  testimonials: defineTable({
    name: v.string(),       // Weergavenaam, bijv. "Anne" of "Thomas, 34"
    quote: v.string(),      // De reviewtekst
    stars: v.number(),      // 1–5
    order: v.number(),
    isActive: v.boolean(),
    // Status: "approved" = zichtbaar, "pending" = wacht op goedkeuring, "rejected" = afgewezen
    status: v.optional(v.union(v.literal("pending"), v.literal("approved"), v.literal("rejected"))),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_active_order", ["isActive", "order"]),

  // Bewerkbare paginateksten (homepage, landingspagina's, etc.)
  pageContent: defineTable({
    pageKey: v.string(),   // bijv. "homepage"
    content: v.string(),   // JSON string met bewerkbare velden
    updatedAt: v.number(),
  }).index("by_pageKey", ["pageKey"]),

  // Mensen om je heen — paginateksten (singleton)
  mensenopmjeheen_pagina: defineTable({
    hero_titel: v.string(),
    hero_subtitel: v.string(),
    slot_tekst: v.optional(v.string()),
    filter_lezen: v.optional(v.string()),
    filter_praten: v.optional(v.string()),
    filter_groep: v.optional(v.string()),
    filter_ander: v.optional(v.string()),
    filter_ander_blok_titel: v.optional(v.string()),
    filter_ander_blok_tekst: v.optional(v.string()),
    // Achtergrondkleur per sectie (hex, bewerkbaar in admin). Leeg = standaard licht.
    sectie_filter_kleur: v.optional(v.string()),
    sectie_resultaten_kleur: v.optional(v.string()),
    kaart_icoon_kleur: v.optional(v.string()),
  }),

  // Talk To People — filterbuttons
  t2p_filterbuttons: defineTable({
    tagId: v.string(),      // "lezen" | "praten" | "groep" | "ander" | custom
    tekst: v.string(),                    // korte fallback-tekst (oud)
    titel: v.optional(v.string()),        // kaart-titel (vet)
    beschrijving: v.optional(v.string()), // kaart-tekst eronder
    linkTekst: v.optional(v.string()),    // link-regel met pijl
    iconNaam: v.string(),   // "heart" | "chat" | "users" | "blog" | "paw" | "leaf"
    volgorde: v.number(),
    zichtbaar: v.boolean(),
  }),

  // Mensen om je heen — categorieën
  mensenopmjeheen_categorieen: defineTable({
    naam: v.string(),
    volgorde: v.number(),
    zichtbaar: v.boolean(),
    imageStorageId: v.optional(v.id("_storage")),
    filterTags: v.optional(v.array(v.string())),
    emoji: v.optional(v.string()),
  }),

  // Mensen om je heen — initiatieven
  mensenopmjeheen_initiatieven: defineTable({
    categorie_id: v.id("mensenopmjeheen_categorieen"),
    naam: v.string(),
    beschrijving: v.string(),
    url: v.string(),
    artikelSlug: v.optional(v.string()),   // kaart linkt naar /blog/<slug>; artikel linkt extern
    volgorde: v.number(),
    zichtbaar: v.boolean(),
    imageStorageId: v.optional(v.id("_storage")),
  }),

  // Afgehaakte checkouts: iemand vult op de checkout naam + e-mail in (dan pas
  // kennen we hem), maar rondt de betaling niet af. Stripe laat zo'n poging staan
  // als "onvolledig". Hier houden we hem bij zodat we kunnen herinneren.
  checkoutPogingen: defineTable({
    email: v.string(),
    naam: v.optional(v.string()),
    slug: v.string(),                      // welk product/checkout
    productNaam: v.optional(v.string()),
    bedragCenten: v.optional(v.number()),
    paymentIntentId: v.string(),           // koppeling met Stripe
    createdAt: v.number(),                 // moment van invullen
    betaaldAt: v.optional(v.number()),     // gezet zodra de betaling slaagt
    herinneringAt: v.optional(v.number()), // laatste herinneringsmail
    herinneringen: v.number(),             // hoeveel herinneringen verstuurd
    afgemeld: v.optional(v.boolean()),     // afgemeld via de link in de mail
  })
    .index("by_paymentIntent", ["paymentIntentId"])
    .index("by_createdAt", ["createdAt"])
    .index("by_email", ["email"]),

  // Oplopende factuurnummers, toegekend bij een geslaagde betaling (niet bij elke
  // half-afgemaakte sessie), zodat de nummering netjes doorloopt zonder gaten.
  facturen: defineTable({
    paymentIntentId: v.string(), // koppeling met Stripe (idempotent per betaling)
    nummer: v.string(),          // bijv. "2026-0001"
    createdAt: v.number(),
  }).index("by_paymentIntent", ["paymentIntentId"]),

  // Teller per jaar voor de oplopende factuurnummers (één rij per jaar).
  factuurTeller: defineTable({
    jaar: v.number(),
    laatste: v.number(),
  }).index("by_jaar", ["jaar"]),

  // Instellingen voor de herinneringsmail bij een afgehaakte checkout (één rij).
  // Eén centraal verzendschema voor de hele Even Houvast-opvolgfunnel: per intern
  // mailnummer (1..6) de dag na de brief. Geldt voor ALLE verliestypes tegelijk, zodat
  // de timing nooit per type kan afwijken. Singleton-rij (er is er hoogstens één).
  ehVerzendSchema: defineTable({
    mail1: v.number(),
    mail2: v.number(),
    mail3: v.number(),
    mail4: v.number(),
    mail5: v.number(),
    mail6: v.number(),
    updatedAt: v.number(),
  }),

  // Beheerbare URL-redirects (301/302). Vervangt de soft 404 voor hernoemde of
  // verwijderde pagina's: de bezoeker en Google gaan door naar de juiste URL.
  redirects: defineTable({
    from: v.string(),        // pad, genormaliseerd: "/blog/oude-slug"
    to: v.string(),          // pad of volledige URL: "/blog/nieuwe-slug" of "https://..."
    permanent: v.boolean(),  // true = 301 (blijvend), false = 302 (tijdelijk)
    active: v.boolean(),
    hits: v.optional(v.number()), // hoe vaak gebruikt
    note: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_from", ["from"]),

  checkoutHerstelConfig: defineTable({
    actief: v.boolean(),          // mails aan/uit; staat standaard uit
    urenWachten: v.number(),      // hoe lang na het afhaken mail 1 gaat
    urenTweede: v.optional(v.number()), // hoe lang ná mail 1 mail 2 gaat
    maxHerinneringen: v.number(), // 1 of 2
    // Verzendvenster in Nederlandse tijd: mails die 's nachts "rijp" worden,
    // wachten tot de ochtend. Niemand wil om 3 uur 's nachts deze mail krijgen.
    vensterVan: v.optional(v.number()),  // uur, bv. 8
    vensterTot: v.optional(v.number()),  // uur, bv. 21
    updatedAt: v.number(),
  }),

  // ─── Zij aan Zij: boekbare gesprekken ───────────────────────────────────────
  // Instellingen (één rij): vaste videoruimte + programma-opzet.
  bookingConfig: defineTable({
    videoRoomUrl: v.optional(v.string()),   // vaste videolink (met wachtkamer)
    aantalGesprekken: v.optional(v.number()),// standaard 4
    intervalDagen: v.optional(v.number()),  // standaard 14 (om de 2 weken)
    durenJson: v.optional(v.string()),      // JSON, bv. [60,45,45,60] (minuten)
    weken: v.optional(v.number()),          // programmaduur in weken (standaard 8)
    updatedAt: v.number(),
  }),
  // Terugkerende beschikbaarheid: weekdag + tijd, aan/uit te zetten.
  bookingSlots: defineTable({
    weekday: v.number(),   // 0=zondag .. 6=zaterdag (JS getDay)
    tijd: v.string(),      // "HH:MM"
    actief: v.boolean(),
    updatedAt: v.number(),
  }),
  // Losse geblokkeerde dagen (vakantie e.d.).
  bookingBlocks: defineTable({
    datum: v.string(),     // "YYYY-MM-DD"
    reden: v.optional(v.string()),
  }).index("by_datum", ["datum"]),
  // Een deelnemer (na goedkeuring/aankoop) met een eigen boeklink.
  bookingClients: defineTable({
    naam: v.string(),
    email: v.string(),
    token: v.string(),
    videoRoomUrl: v.optional(v.string()),
    status: v.string(),    // "nieuw" | "gepland" | "afgerond" | "geannuleerd"
    startDatum: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_token", ["token"]).index("by_email", ["email"]),
  // Eén afspraak = één regel. Losstaand te verzetten/afmelden.
  appointments: defineTable({
    clientId: v.id("bookingClients"),
    clientNaam: v.string(),
    clientEmail: v.string(),
    index: v.number(),     // 1..N
    datum: v.string(),     // "YYYY-MM-DD" (Nederlandse tijd)
    tijd: v.string(),      // "HH:MM"
    duurMin: v.number(),
    status: v.string(),    // "gepland" | "verzet" | "afgemeld" | "afgerond"
    token: v.string(),     // eigen link om deze afspraak te verzetten
    origineelDatum: v.optional(v.string()),
    origineelTijd: v.optional(v.string()),
    reminderSentAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_client", ["clientId"]).index("by_token", ["token"]).index("by_datum", ["datum"]),

  // Kennismakingsgesprek (gratis, vóór aankoop): Ien stelt een paar concrete
  // data+tijden voor, de genodigde kiest er één. Losse/mailbare link per persoon.
  kennismakingen: defineTable({
    naam: v.string(),
    email: v.string(),
    token: v.string(),
    optiesJson: v.string(),            // JSON: [{ datum:"YYYY-MM-DD", tijd:"HH:MM" }]
    gekozenDatum: v.optional(v.string()),
    gekozenTijd: v.optional(v.string()),
    duurMin: v.optional(v.number()),   // standaard 30
    status: v.string(),                // "uitgenodigd" | "gepland" | "afgezegd"
    videoRoomUrl: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_token", ["token"]),

  // ── Blok-gebaseerde landingspagina's (nieuw, herbruikbaar per verliestype) ──
  // Eén pagina = geordende lijst blokken (blocksJson). Elk blok: { key, type,
  // verborgen?, achtergrond?, ...typespecifieke velden }. Afbeeldingen in blokken
  // zijn strings: een publiek pad ("/images/..") of "storage:<id>" (upload), die
  // in getBySlug wordt omgezet naar een URL. Dupliceerbaar in de admin.
  blokPaginas: defineTable({
    slug: v.string(),                 // URL slug, bv. "zij-aan-zij"
    naam: v.string(),                 // interne naam in admin
    pageTitle: v.string(),            // browser-titel
    verliestype: v.optional(v.string()),
    categorie: v.optional(v.string()), // "zij-aan-zij" (standaard) | "product" (Producten-menu)
    accentKleur: v.optional(v.string()), // hex accentkleur, bv. "#4a7c59"; leeg = standaard groen
    // Zwevende Even Houvast-pop-up (zoals op de oude LP's), per pagina aan/uit.
    ehPopupAan: v.optional(v.boolean()),
    ehPopupModus: v.optional(v.string()), // "knop" | "kaart" (80% scroll) | "knop-kaart"
    ehPopupTekst: v.optional(v.string()),
    ehPopupKnopTekst: v.optional(v.string()),
    ehPopupKnopUrl: v.optional(v.string()),
    ehPopupKnopKleur: v.optional(v.string()),
    gepubliceerd: v.boolean(),
    metaDescription: v.optional(v.string()),
    blocksJson: v.string(),           // geordende array van blokken
    updatedAt: v.number(),
  }).index("by_slug", ["slug"]),

  // Intake-inzendingen per blok-pagina.
  blokIntakes: defineTable({
    paginaSlug: v.string(),
    naam: v.string(),
    email: v.string(),
    veldenJson: v.string(),           // alle antwoorden als JSON
    status: v.optional(v.string()),   // "nieuw" | "gelezen" | "gepland" | ...
    createdAt: v.number(),
  }).index("by_slug", ["paginaSlug"]),

  // Admin-bewerkbare intake-formulierteksten per verliestype (defaults in code).
  intakeFormulieren: defineTable({
    verliestype: v.string(),          // "persoon" | "kinderloos" | ...
    configJson: v.string(),           // volledige IntakeConfig als JSON
    updatedAt: v.number(),
  }).index("by_verliestype", ["verliestype"]),

  // ───────── Gedenkplekken (online gedenkplek voor huisdier/mens) ─────────
  // Een warme, deelbare pagina ter nagedachtenis. De maker beheert via een
  // geheime sleutel (géén admin/inlog). Puur additief; raakt geen bestaande data.
  gedenkplekken: defineTable({
    slug: v.string(),                                   // deel-URL, bijv. "loeka"
    type: v.union(v.literal("huisdier"), v.literal("mens")),
    naam: v.string(),
    vanaf: v.optional(v.string()),                      // geboortejaar/datum (vrij veld)
    tot: v.optional(v.string()),                        // sterftejaar/datum
    herinnering: v.string(),                            // de "quote"
    hoofdfotoStorageId: v.optional(v.id("_storage")),
    beheertoken: v.string(),                            // geheime sleutel voor de maker
    makerEmail: v.optional(v.string()),                 // voor de goedkeur-seintjes
    zichtbaarheid: v.union(v.literal("link"), v.literal("openbaar")),
    betaald: v.boolean(),                               // Milestone 2
    betaaldTot: v.optional(v.number()),                 // M2 jaarmodel: vervaldatum (ms). Leeg = nog nooit betaald.
    betaaldOp: v.optional(v.number()),                  // Datum eerste betaling (ms) — voor conversie-telling. Leeg bij plekken van vóór deze meting (val terug op `aangemaakt`).
    online: v.optional(v.boolean()),                    // "betalen om te delen": publiek zichtbaar/deelbaar? Leeg = plek van vóór het deel-slot (blijft zichtbaar).
    hartjes: v.number(),                                // teller losgelaten hartjes
    aangemaakt: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_beheertoken", ["beheertoken"]),

  gedenkBerichten: defineTable({
    gedenkplekId: v.id("gedenkplekken"),
    naam: v.string(),
    tekst: v.string(),
    fotoStorageId: v.optional(v.id("_storage")),
    goedgekeurd: v.boolean(),                           // standaard false: eerst goedkeuren
    aangemaakt: v.number(),
  }).index("by_gedenkplek", ["gedenkplekId"]),
});
