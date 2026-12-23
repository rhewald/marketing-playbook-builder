import assert from "node:assert/strict";
import { detectDiscovery, collectTechnologyCandidates } from "../src/lib/discovery.mjs";
const origin="https://store.example";
const page=html=>({page:"homepage",origin,html});
const scr=url=>'<script src="'+url+'"></script>';
const examples=[
["Adobe Experience Platform Tags","https://assets.adobedtm.com/demo/launch.js"],["Zipchat","https://app.zipchat.ai/widget/zipchat.js"],["Ordergroove","https://static.ordergroove.com/demo/main.js"],["Awin","https://www.dwin1.com/demo.js"],["impact.com","https://utt.impactcdn.com/demo.js"],["Brevo PushOwl","https://cdn.shopify.com/extensions/demo/pushowl-370/assets/pushowl-shopify.js"],["UpPromote","https://cdn.shopify.com/extensions/demo/affliate-by-secomapp-12/assets/core.min.js"],["Mailjet","https://app.mailjet.com/demo/pas-nc-embedded-v2.js"],
["Klaviyo","https://static.klaviyo.com/onsite/js/demo/klaviyo.js"],
["Klaviyo","https://a.klaviyo.com/media/js/onsite/onsite.js"],
["Omnisend","https://omnisnippet1.com/"],["Mailchimp","https://chimpstatic.com/mcjs-connected/js/users/a/b.js"],
["Attentive","//cdn.attn.tv/demo/dtag.js"],["Postscript","https://sdk.postscript.io/sdk.bundle.js"],["Braze","https://js.appboycdn.com/web-sdk/7.2/braze.min.js"],
["Smile.io","https://js.smile.io/v1/smile-ui.js"],["Smile.io","https://cdn.shopify.com/extensions/fake/fake-version/assets/smile-loader.js"],
["LoyaltyLion","https://sdk.loyaltylion.net/static/2/loader.js"],["Yotpo Loyalty & Referrals","https://cdn-loyalty.yotpo.com/loader/demo.js"],["Yotpo","https://cdn-widgetsrepository.yotpo.com/v1/loader/demo"],["Yotpo Reviews","https://staticw2.yotpo.com/demo/widget.js"],
["Bazaarvoice","https://apps.bazaarvoice.com/deployments/demo/dev/en_US/bv.js"],["Loox","//loox.io/widget/loox.js"],["Stamped","https://cdn1.stamped.io/files/widget.min.js"],["Junip","https://widgets.juniphq.com/v1/junip_shopify.js"],
["Okendo Reviews","https://cdn-static.okendo.io/reviews-widget-plus/js/okendo-reviews.js"],["Okendo Loyalty","https://cdn-static.okendo.io/loyalty/js/init-onsite.js"],["Okendo Referrals","https://cdn-static.okendo.io/referrals/js/referrals-api.js"],["Okendo Quizzes","https://surveys.okendo.io/js/okendo-connect.quizzes.js"],
["HubSpot","https://js.hs-scripts.com/12345.js"],["HubSpot","https://js-na1.hs-scripts.com/12345.js"],["HubSpot","https://js.hsforms.net/forms/embed/12345.js"],
["Twilio Segment","https://cdn.segment.com/analytics.js/v1/demo/analytics.min.js"],["Tealium","https://tags.tiqcdn.com/utag/demo/main/prod/utag.js"],
["TikTok Pixel","https://analytics.tiktok.com/i18n/pixel/events.js"],["Pinterest Tag","https://s.pinimg.com/ct/core.js"],["Snap Pixel","https://sc-static.net/scevent.min.js"],["Microsoft Advertising UET","https://bat.bing.com/bat.js"],["Meta Pixel","https://connect.facebook.net/en_US/fbevents.js"],["Google Tag Manager","https://www.googletagmanager.com/gtm.js?id=GTM-DEMO"],
["Google Ads tag","https://www.googletagmanager.com/gtag/js?id=AW-12345"],["Google Analytics 4","https://www.googletagmanager.com/gtag/js?id=G-EXAMPLE"],["Google tag","https://www.googletagmanager.com/gtag/js?id=GT-EXAMPLE"],
["Gorgias","https://config.gorgias.chat/gorgias-chat-bundle-loader.js"],["Intercom","https://widget.intercom.io/widget/"],["Tidio","https://code.tidio.co/demo.js"],["Zendesk","https://static.zdassets.com/ekr/snippet.js"],["Typeform","https://embed.typeform.com/next/embed.js"],
["Tolstoy","https://play.gotolstoy.com/widget-v2/widget.js"],["AMP Back in Stock","https://backinstock.useamp.com/widget/demo.js"],["Microsoft Clarity","https://www.clarity.ms/tag/"],["UserWay","https://cdn.userway.org/widget.js"],
["Searchspring","https://snapui.searchspring.io/demo/bundle.js"],["Re:amaze","https://cdn.reamaze.com/assets/reamaze.js"],["Trustpilot","https://widget.trustpilot.com/bootstrap/v5/tp.widget.bootstrap.min.js"],["REVIEWS.io","https://widget.reviews.io/product/dist.js"],["PowerReviews","https://ui.powerreviews.com/stable/4.1/ui.js"],["Growave","https://static.growave.io/growave-build/main.test123.js"],["Intelligems","https://cdn.intelligems.io/esm/test/bundle.js"],["Noibu","https://cdn.noibu.com/collect-core.js"],["Criteo OneTag","https://dynamic.criteo.com/js/ld/ld.js"],["CookieYes","https://cdn-cookieyes.com/client_data/demo/script.js"],["Optimizely","https://cdn.optimizely.com/js/12345.js"],["Judge.me","https://cdn.shopify.com/extensions/fake/judgeme-910/assets/loader.js"],["Wizzy","https://cdn.shopify.com/extensions/fake/wizzy-search-filters-2/assets/wizzyCommon.min.js"]
];
for (const [name,url] of examples) assert.ok(detectDiscovery([page(scr(url))]).findings.some(f=>f.vendor===name),name+" not detected");
for (const [name,html] of [
["Replo",'<div data-replo-price="12.99"></div>'],["Judge.me",'<div class="jdgm-widget"></div>'],["PageFly",'<div data-pf-type="Section"></div>'],["Unbounce",'<div id="lp-pom-root"></div>'],["Okendo Reviews",'<div data-oke-widget></div>'],["Typeform",'<div data-tf-widget="demo"></div>'],["Smile.io",'<a data-smile-deep-link="home">Rewards</a>'],["LoyaltyLion",'<div id="loyaltylion"></div>']
]) assert.ok(detectDiscovery([page(html)]).findings.some(f=>f.vendor===name),name+" widget not detected");
const negative=detectDiscovery([page('<p>Klaviyo Zendesk Replo</p><script type="application/ld+json">{"src":"https://static.klaviyo.com/onsite/js/klaviyo.js"}</script><template><div data-oke-widget></div></template><pre><div class="jdgm-widget"></div></pre><script>const html = "<div data-pf-type=Section></div>";</script>'+scr("https://static.klaviyo.com.evil.example/onsite/js/klaviyo.js")+scr("https://www.googletagmanager.com/gtm.js?id=GTM-DEMO")+scr("https://cdn.shopify.com/extensions/fake/searchanise/assets/disable-app.js"))]);
assert.deepEqual(negative.findings.map(f=>f.vendor),["Google Tag Manager"]);
const unknowns=collectTechnologyCandidates([page(scr("https://somevendor.example/sdk/loader.js?key=private")+scr("https://somevendor.example/sdk/acct-123456789.js")+scr("https://cdn.shopify.com/extensions/privateid/some-vendor-123/assets/widget.js?private=1")+scr("https://static.klaviyo.com/onsite/js/demo/klaviyo.js"))]);
assert.ok(unknowns.some(x=>x.host==="somevendor.example" && x.asset==="loader.js"));
assert.ok(unknowns.some(x=>x.app==="some-vendor" && x.asset==="widget.js"));
assert.ok(!JSON.stringify(unknowns).includes("private") && !JSON.stringify(unknowns).includes("123456789") && !JSON.stringify(unknowns).includes("klaviyo"));
assert.equal(detectDiscovery([],true).status,"blocked");
assert.equal(detectDiscovery([page(scr("https://static.klaviyo.com/onsite/js/klaviyo.js"))],true).homepageBlocked,true);
console.log("Technology stack fixture checks passed: "+examples.length+" URL cases, 8 markup cases, false-positive controls, and lookup-candidate redaction.");
