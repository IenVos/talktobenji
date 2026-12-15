/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as _tmpFotoBody from "../_tmpFotoBody.js";
import type * as _tmpRelatieLeads from "../_tmpRelatieLeads.js";
import type * as admin from "../admin.js";
import type * as adminAuth from "../adminAuth.js";
import type * as ai from "../ai.js";
import type * as analytics from "../analytics.js";
import type * as authAdapter from "../authAdapter.js";
import type * as authSchema from "../authSchema.js";
import type * as benjiLimiet from "../benjiLimiet.js";
import type * as benjiStart from "../benjiStart.js";
import type * as benjiTeasers from "../benjiTeasers.js";
import type * as blogPosts from "../blogPosts.js";
import type * as blokPaginaErZijnSeed from "../blokPaginaErZijnSeed.js";
import type * as blokPaginaKiezenSeed from "../blokPaginaKiezenSeed.js";
import type * as blokPaginaPrijzenSeed from "../blokPaginaPrijzenSeed.js";
import type * as blokPaginas from "../blokPaginas.js";
import type * as blokPaginasSeed from "../blokPaginasSeed.js";
import type * as blokPaginasVerliestypeSeed from "../blokPaginasVerliestypeSeed.js";
import type * as blokPaginasZazVerliestypeSeed from "../blokPaginasZazVerliestypeSeed.js";
import type * as booking from "../booking.js";
import type * as botDetection from "../botDetection.js";
import type * as broadcasts from "../broadcasts.js";
import type * as chat from "../chat.js";
import type * as chatCrypto from "../chatCrypto.js";
import type * as checkoutAlgemeenNA from "../checkoutAlgemeenNA.js";
import type * as checkoutGebruik from "../checkoutGebruik.js";
import type * as checkoutHerstel from "../checkoutHerstel.js";
import type * as checkoutProducts from "../checkoutProducts.js";
import type * as checkoutValidators from "../checkoutValidators.js";
import type * as comingSoonFeatures from "../comingSoonFeatures.js";
import type * as credentials from "../credentials.js";
import type * as crons from "../crons.js";
import type * as ctaBlocks from "../ctaBlocks.js";
import type * as dataExport from "../dataExport.js";
import type * as deleteAccount from "../deleteAccount.js";
import type * as ehConcepten from "../ehConcepten.js";
import type * as ehMailFooter from "../ehMailFooter.js";
import type * as emailStats from "../emailStats.js";
import type * as emailTemplates from "../emailTemplates.js";
import type * as emailTemplatesDefaults from "../emailTemplatesDefaults.js";
import type * as emails from "../emails.js";
import type * as embeddings from "../embeddings.js";
import type * as evenHouvastOpvolg from "../evenHouvastOpvolg.js";
import type * as evergreen from "../evergreen.js";
import type * as exampleData from "../exampleData.js";
import type * as facturen from "../facturen.js";
import type * as featureVotes from "../featureVotes.js";
import type * as feedback from "../feedback.js";
import type * as fixBenjiProductenSeed from "../fixBenjiProductenSeed.js";
import type * as gedenkplekken from "../gedenkplekken.js";
import type * as giftActions from "../giftActions.js";
import type * as giftCodes from "../giftCodes.js";
import type * as giftScheduled from "../giftScheduled.js";
import type * as handreikingen from "../handreikingen.js";
import type * as homepageFaq from "../homepageFaq.js";
import type * as houvast from "../houvast.js";
import type * as http from "../http.js";
import type * as inactiveAccounts from "../inactiveAccounts.js";
import type * as inspiratie from "../inspiratie.js";
import type * as jaarRenewal from "../jaarRenewal.js";
import type * as kaalBetaalpaginas from "../kaalBetaalpaginas.js";
import type * as kennismaking from "../kennismaking.js";
import type * as klantbeheer from "../klantbeheer.js";
import type * as knowledgeBase from "../knowledgeBase.js";
import type * as landingPages from "../landingPages.js";
import type * as mailFunnel from "../mailFunnel.js";
import type * as mailGroepen from "../mailGroepen.js";
import type * as memories from "../memories.js";
import type * as mensenOmJeHeen from "../mensenOmJeHeen.js";
import type * as momentenScript from "../momentenScript.js";
import type * as nietAlleen from "../nietAlleen.js";
import type * as nietAlleenAnkerContent from "../nietAlleenAnkerContent.js";
import type * as nietAlleenContent from "../nietAlleenContent.js";
import type * as nietAlleenEenzaamheidContent from "../nietAlleenEenzaamheidContent.js";
import type * as nietAlleenEmails from "../nietAlleenEmails.js";
import type * as nietAlleenKinderloosContent from "../nietAlleenKinderloosContent.js";
import type * as nietAlleenLevering from "../nietAlleenLevering.js";
import type * as nieuwsbrief from "../nieuwsbrief.js";
import type * as notes from "../notes.js";
import type * as onderweg from "../onderweg.js";
import type * as opschoonDubbeleProducten from "../opschoonDubbeleProducten.js";
import type * as pageContent from "../pageContent.js";
import type * as pillars from "../pillars.js";
import type * as preferences from "../preferences.js";
import type * as pushNotifications from "../pushNotifications.js";
import type * as pushSubscriptions from "../pushSubscriptions.js";
import type * as redirects from "../redirects.js";
import type * as reflecties from "../reflecties.js";
import type * as security from "../security.js";
import type * as seedData from "../seedData.js";
import type * as seedTypeVarianten from "../seedTypeVarianten.js";
import type * as settings from "../settings.js";
import type * as siteAnalytics from "../siteAnalytics.js";
import type * as sources from "../sources.js";
import type * as stripeEvents from "../stripeEvents.js";
import type * as subscriptions from "../subscriptions.js";
import type * as supportFaq from "../supportFaq.js";
import type * as testimonials from "../testimonials.js";
import type * as trials from "../trials.js";
import type * as updateAccountShotsSeed from "../updateAccountShotsSeed.js";
import type * as user from "../user.js";
import type * as verliesTypen from "../verliesTypen.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  _tmpFotoBody: typeof _tmpFotoBody;
  _tmpRelatieLeads: typeof _tmpRelatieLeads;
  admin: typeof admin;
  adminAuth: typeof adminAuth;
  ai: typeof ai;
  analytics: typeof analytics;
  authAdapter: typeof authAdapter;
  authSchema: typeof authSchema;
  benjiLimiet: typeof benjiLimiet;
  benjiStart: typeof benjiStart;
  benjiTeasers: typeof benjiTeasers;
  blogPosts: typeof blogPosts;
  blokPaginaErZijnSeed: typeof blokPaginaErZijnSeed;
  blokPaginaKiezenSeed: typeof blokPaginaKiezenSeed;
  blokPaginaPrijzenSeed: typeof blokPaginaPrijzenSeed;
  blokPaginas: typeof blokPaginas;
  blokPaginasSeed: typeof blokPaginasSeed;
  blokPaginasVerliestypeSeed: typeof blokPaginasVerliestypeSeed;
  blokPaginasZazVerliestypeSeed: typeof blokPaginasZazVerliestypeSeed;
  booking: typeof booking;
  botDetection: typeof botDetection;
  broadcasts: typeof broadcasts;
  chat: typeof chat;
  chatCrypto: typeof chatCrypto;
  checkoutAlgemeenNA: typeof checkoutAlgemeenNA;
  checkoutGebruik: typeof checkoutGebruik;
  checkoutHerstel: typeof checkoutHerstel;
  checkoutProducts: typeof checkoutProducts;
  checkoutValidators: typeof checkoutValidators;
  comingSoonFeatures: typeof comingSoonFeatures;
  credentials: typeof credentials;
  crons: typeof crons;
  ctaBlocks: typeof ctaBlocks;
  dataExport: typeof dataExport;
  deleteAccount: typeof deleteAccount;
  ehConcepten: typeof ehConcepten;
  ehMailFooter: typeof ehMailFooter;
  emailStats: typeof emailStats;
  emailTemplates: typeof emailTemplates;
  emailTemplatesDefaults: typeof emailTemplatesDefaults;
  emails: typeof emails;
  embeddings: typeof embeddings;
  evenHouvastOpvolg: typeof evenHouvastOpvolg;
  evergreen: typeof evergreen;
  exampleData: typeof exampleData;
  facturen: typeof facturen;
  featureVotes: typeof featureVotes;
  feedback: typeof feedback;
  fixBenjiProductenSeed: typeof fixBenjiProductenSeed;
  gedenkplekken: typeof gedenkplekken;
  giftActions: typeof giftActions;
  giftCodes: typeof giftCodes;
  giftScheduled: typeof giftScheduled;
  handreikingen: typeof handreikingen;
  homepageFaq: typeof homepageFaq;
  houvast: typeof houvast;
  http: typeof http;
  inactiveAccounts: typeof inactiveAccounts;
  inspiratie: typeof inspiratie;
  jaarRenewal: typeof jaarRenewal;
  kaalBetaalpaginas: typeof kaalBetaalpaginas;
  kennismaking: typeof kennismaking;
  klantbeheer: typeof klantbeheer;
  knowledgeBase: typeof knowledgeBase;
  landingPages: typeof landingPages;
  mailFunnel: typeof mailFunnel;
  mailGroepen: typeof mailGroepen;
  memories: typeof memories;
  mensenOmJeHeen: typeof mensenOmJeHeen;
  momentenScript: typeof momentenScript;
  nietAlleen: typeof nietAlleen;
  nietAlleenAnkerContent: typeof nietAlleenAnkerContent;
  nietAlleenContent: typeof nietAlleenContent;
  nietAlleenEenzaamheidContent: typeof nietAlleenEenzaamheidContent;
  nietAlleenEmails: typeof nietAlleenEmails;
  nietAlleenKinderloosContent: typeof nietAlleenKinderloosContent;
  nietAlleenLevering: typeof nietAlleenLevering;
  nieuwsbrief: typeof nieuwsbrief;
  notes: typeof notes;
  onderweg: typeof onderweg;
  opschoonDubbeleProducten: typeof opschoonDubbeleProducten;
  pageContent: typeof pageContent;
  pillars: typeof pillars;
  preferences: typeof preferences;
  pushNotifications: typeof pushNotifications;
  pushSubscriptions: typeof pushSubscriptions;
  redirects: typeof redirects;
  reflecties: typeof reflecties;
  security: typeof security;
  seedData: typeof seedData;
  seedTypeVarianten: typeof seedTypeVarianten;
  settings: typeof settings;
  siteAnalytics: typeof siteAnalytics;
  sources: typeof sources;
  stripeEvents: typeof stripeEvents;
  subscriptions: typeof subscriptions;
  supportFaq: typeof supportFaq;
  testimonials: typeof testimonials;
  trials: typeof trials;
  updateAccountShotsSeed: typeof updateAccountShotsSeed;
  user: typeof user;
  verliesTypen: typeof verliesTypen;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
