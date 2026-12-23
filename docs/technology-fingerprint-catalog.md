# Cavaco Marketing Playbook — technology fingerprint catalog

**Research date:** December 22, 2026.

**Decision:** Show a single alphabetical Technologies detected list in the merchant-facing playbook. Keep category, evidence, page coverage, and signal type as internal metadata. Linked social profiles are separate from the software a merchant uses to publish.

## Actual source and pilot

Source: [ICP Commerce Companies Without Contacts – US and Canada (Rob's Store Leads file)](https://docs.google.com/spreadsheets/d/1PPBgVSgaGYrahfu0HZt-wlEJW_y1tmkVNU3LhRSQ7f4/edit?gid=809019808#gid=809019808).

- 2,664 store-domain rows: 1,935 Shopify, 238 BigCommerce, 223 Magento, 203 WooCommerce, 65 Salesforce Commerce Cloud.
- Purposive sample: 20 stores, four per source platform, selected for catalog variety. Not statistically representative.
- Anonymous public homepage requests only, bounded time and body size. Seventeen returned HTTP 200; three returned HTTP 403. No attempt to bypass access restrictions. Recorded platform is the source spreadsheet's classification, not independently verified at every site.
- The existing playbook also reuses sampled product pages when available; for Shopify it may inspect one additional public PDP within the time budget.
- A detected tag is not a paid-subscription record, proof of feature activation, ad spend, or actual use of an email, SMS or CRM channel. An absent tag is not proof the tool is absent.

## Technology catalog

The first registry supports 78 named technology/product labels, with precise vendor-host/path rules or widget markup. The public display does not group vendors by inferred use. The following are the internal research categories; some suites appear in multiple categories only when there is product-specific evidence.

| Internal category | Technologies in scope (examples) |
|---|---|
| Search, recommendations & merchandising | Cavaco, Algolia, Constructor, Searchspring, Sitecore Discover, Bloomreach Discovery, Coveo, Nosto, Rebuy, Klevu, Dynamic Yield, Boost, Fast Simon, Clerk.io, Doofinder, Wizzy |
| Email, SMS & push | Klaviyo, Omnisend, Mailchimp, Attentive, Postscript, Braze, Mailjet, Brevo PushOwl |
| Loyalty & referrals | Smile.io, LoyaltyLion, Yotpo Loyalty & Referrals, Okendo Loyalty, Okendo Referrals, Growave (suite) |
| Reviews | Judge.me, Yotpo Reviews, Okendo Reviews, REVIEWS.io, PowerReviews, Bazaarvoice, Loox, Stamped, Junip, Trustpilot |
| Landing & page builders | Replo, PageFly, Unbounce; Shogun, GemPages, Instapage and Funnelish require more verified samples |
| Lead capture & quizzes | Typeform, Okendo Quizzes; follow up Octane AI, RevenueHunt, Privy, Justuno and OptiMonk |
| CRM, CDP & tag management signals | HubSpot, Twilio Segment, Tealium, Adobe Experience Platform Tags |
| Ad tags | Meta Pixel, Google Ads tag, TikTok Pixel, Pinterest Tag, Snap Pixel, Microsoft Advertising UET, Criteo OneTag |
| Analytics & experimentation | Google Analytics 4, Google Tag Manager, Google tag, Microsoft Clarity, Optimizely, Intelligems, Noibu |
| Support & chat | Re:amaze, Gorgias, Zipchat, Tidio, Zendesk, Intercom |
| Shoppable content and media | Tolstoy; investigate Taggshop and other shoppable media tools |
| Affiliates, retention, subscriptions, consent | Awin, impact.com, UpPromote, AMP Back in Stock, Ordergroove, CookieYes, UserWay |

## Fallback: how the catalog gets smarter

1. **Match known evidence first.** Registry fields: canonical technology name, internal category, exact origin/asset or widget attribute, signal type, primary documentation or observed public storefront plus corroborating vendor source, review date.
2. **If unresolved, queue candidates.** Retain only third-party public host + safe script basename, or Shopify app slug + basename. Strip query strings, credentials, merchant/account identifiers, and raw inline JavaScript. Exclude infrastructure and explicitly disabled scripts. A candidate is never displayed as a detected technology.
3. **Look up the origin**, not a merchant's private data. Check vendor docs, official SDK repo, official app listing, and real public storefront evidence. Domain ownership alone is not enough to identify a specific application, especially on shared CDNs.
4. **Promote only verified fingerprints:** add exact host/path or DOM attribute, source, and positive/negative fixtures. Test lookalike domains, prose, JSON-LD, commented code, disabled scripts, shared suite loaders and duplicates. Re-run sample and review coverage.
5. **Runtime fallback is intentionally bounded:** internal scan CLI emits sanitized unknown candidates; no auto-query or charge in the public merchant scan. An internal review batch can deduplicate and research candidates later. New paid lookup providers and external spend require approval.
6. **Blocked page:** return "Couldn't inspect public storefront pages." Never circumvent access controls or infer absence. If licensed data is available, a separately sourced lookup can supplement it.

### Live fingerprints discovered on Rob's stores

| Observed pattern, IDs redacted | Technology | Primary verification |
|---|---|---|
| snapui.searchspring.io/<site>/bundle.js | Searchspring | Actual on Factory Direct Jewelry and UHS Hardware; [Snap docs](https://help.searchspring.net/hc/en-us/articles/8296333933595-Snap-installation-instructions-for-Segmented-Merchandising). |
| cdn.shopify.com/extensions/<id>/<version>/assets/smile-loader.js | Smile.io | Actual on 100% and UHS Hardware; [Smile developer integration](https://smile.io/features/headless). |
| widget.reviews.io/product/dist.js | REVIEWS.io | Actual merchant pages and [official widget docs](https://support.reviews.io/en/articles/9184952-product-rich-snippets). |
| ui.powerreviews.com/stable/<version>/ui.js | PowerReviews | Peter Glenn plus [vendor reference](https://community.syndigo.com/kb/PowerReviews_GettingStarted/javascript-reference-guide/19388). |
| cdn.reamaze.com/assets/reamaze.js | Re:amaze | Cases, Dynamic Nail Supply, Factory Direct Jewelry; [vendor install docs](https://www.reamaze.com/developer/widget). |
| cdn.optimizely.com/js/<project>.js | Optimizely | PetMeds plus [vendor snippet docs](https://docs.optimizely.com/web-experimentation/docs/install-the-web-experimentation-snippet-securely). |
| widget.trustpilot.com/bootstrap/v5/tp.widget.bootstrap.min.js | Trustpilot | Several BigCommerce stores; [vendor widget docs](https://help.trustpilot.com/s/article/Add-a-TrustBox-widget-to-a-single-page-application?language=en_US). |
| cdn.noibu.com/collect-core.js | Noibu | Homemakers, Peter Glenn, Roots; [vendor installation](https://help.noibu.com/articles/5017719621-deploying-the-noibu-script-tealium-iq). |
| js.hs-scripts.com/<portal>.js | HubSpot | Jackson Systems; [HubSpot tracking docs](https://developers.hubspot.com/docs/api-reference/latest/account/settings/tracking-code/overview). |
| cdn.shopify.com/extensions/<id>/wizzy-search-filters-<v>/assets/wizzyCommon.min.js | Wizzy | Nathan James plus [vendor Shopify integration](https://wizzy.ai/integrations/shopify). |

### Unresolved candidates, not reported as detected tools

- cdn.cquotient.com / gretel.min.js on PetMeds and Roots: possible Salesforce Einstein commerce signal. [Salesforce Einstein activity tracking](https://developer.salesforce.com/docs/commerce/salesforce-commerce/guide/b2b-b2c-comm-activity-tracking-api.html) establishes the product, but the exact script needs further corroboration before inferring it.
- livesearch-metrics.magento-ds.com / liveSearchMetrics.js on 123inkjets: possible Adobe Live Search measurement signal, not proof of its search renderer. [Adobe overview](https://experienceleague.adobe.com/en/docs/commerce/live-search/guide-overview).
- na.shgcdn3.com / collector.js on Surdyk's: possible Shogun; exact origin not sufficiently corroborated.
- Searchanise extension disable-app.js on UHS Hardware: explicitly disabled marker does not establish active search.
- Generic CloudFront, unknown Shopify app name test-sms, and infrastructure paths must not be classified by superficial resemblance.

## Optional external fallback

[Store Leads supported technologies](https://storeleads.app/help/faq/list-of-supported-technologies) and [API](https://storeleads.app/api) distinguish third-party technology from commerce apps. If Cavaco's existing plan and usage rights permit, this can benchmark or supplement a scan, with its own source and freshness labels. [Wappalyzer](https://www.wappalyzer.com/docs/api) and [BuiltWith](https://api.builtwith.com/domain-api) are alternatives; no new lookup credits or subscriptions should be needed for the first version.

Technical sources for widget markers: [Replo](https://support.replo.app/articles/1799213363-custom-development-with-replo), [PageFly](https://pagefly.io/pages/trouble-shooting), [Unbounce](https://documentation.unbounce.com/hc/en-us/articles/360022024432-Removing-the-Underline-from-Text-Links), [Judge.me](https://judge.me/help/en/articles/8394958-platform-independent-widgets), [Okendo](https://docs.okendo.io/docs/on-site/on-site-widgets/reviews-widget), [Typeform](https://developer.typeform.com/developers/embed/vanilla/). Full provider sources accompany the registry in the code.

## Implementation and verification

Run npm run test:technology. For a small explicit store batch, npm run research:tech -- --out review-batch.json store.example second.example creates a private JSON result and deduplicated review queue; no new network lookup or CRM write. Review provider official documentation, promote only matched source-backed signatures, and add fixtures before editing the registry. The internal scripts/run-store.ts can also print sanitized unresolved candidates for review. Do not expose them in merchant-facing UI or send them to paid lookup APIs without approval.
