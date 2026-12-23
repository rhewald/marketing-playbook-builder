# Onsite product discovery fingerprints

A low-cost, deterministic signal inventory, not an installed-app inventory or a competitive assessment. The scanner reads HTML already acquired in the current scan (home and up to three existing sampled product pages). For Shopify only, when budget allows, it additionally reads at most one same-origin public product URL using a validated handle with a maximum two-second timeout, no credentials or redirects. No third-party endpoint calls, JavaScript execution, shopper data, API subscriptions or AI are needed.

The UI reports whether a recognized integration or tracking-only marker was seen, with evidence by page type. An integration is not proof of active search, personalization, recommendations or paid contract. A tracking pixel can be used for an assessment; it is especially weak evidence of which search engine serves results. An absent marker is not evidence of no vendor (headless, consent gating, tag-manager injection, proxying and backend-only integrations can hide scripts). No claim about native search is inferred from a commerce platform.

Initial vendor signature references:
- [Boost theme setup](https://support.boostcommerce.net/en/articles/9365802-for-dev-how-theme-setup-works-app-lib-v2)
- [Fast Simon SDK](https://docs.fastsimon.com/sdk/docs/getting-started)
- [Dynamic Yield script](https://dy.dev/docs/implement-script)
- [Clerk.js CDN](https://docs.clerk.io/docs/clerkjs-cdn)
- [Cavaco Shopify](https://help.cavaco.ai/articles/getting-started-shopify); public app asset observed on revgear.com December 22, 2026.
- [Algolia SDK installation](https://www.algolia.com/doc/libraries/sdk/install) and [Shopify search hooks](https://support.algolia.com/hc/en-us/articles/12205648226193--Shopify-Legacy-How-to-add-search-parameters-in-Shopify)
- [Constructor beacon](https://docs.constructor.com/docs/integrating-with-constructor-behavioral-tracking-loading-the-beacon)
- [Bloomreach Discovery pixel](https://documentation.bloomreach.com/discovery/docs/home-page-view-pixel)
- [Searchspring search API](https://docs.searchspring.com/reference/get-search) and [tracking API](https://docs.searchspring.com/reference/beacon-tracking) and [IntelliSuggest script](https://help.searchspring.net/hc/en-us/articles/201185129-Adding-IntelliSuggest-Tracking)
- [Klevu template JS quickstart](https://docs.klevu.com/template-js/quick-start-smart-search)
- [Nosto script](https://docs.nosto.com/techdocs/implementing-nosto/implement-on-your-website/manual-implementation/add-nosto-script) and [search API](https://docs.nosto.com/techdocs/implementing-nosto/implement-search/implement-search-using-api/using-the-search-api)
- [Sitecore Discover API](https://doc.sitecore.com/discover/en/developers/discover-developer-guide/integrate-using-discover-rest-apis/api-authentication-and-authorization/api-authentication-and-authorization.html)
- [Rebuy onsite script](https://help.rebuyengine.com/en/articles/6120675-how-to-load-rebuy-js-only-on-specific-pages)
- [Doofinder script](https://support.doofinder.com/troubleshooting-articles/search-layer-not-showing)
- [Coveo commerce frontend](https://docs.coveo.com/coveo-platform/commerce/use-in-shopify/custom-implementations/build-atomic-commerce-interfaces-without-using-the-coveo-app-for-shopify)

Run `node scripts/test-discovery.mjs` for deterministic fixtures; `npm run test:rules -- revgear.com` for a live scan (only where public access permits). To qualify prospects use detected integrations plus a human review of the storefront behavior; don't present this as proof of current vendor usage or performance. Add new fingerprints only with vendor documentation and positive/negative fixtures.
