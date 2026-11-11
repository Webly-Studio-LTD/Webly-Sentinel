# SEO Rules

Auto-maintained living reference of current SEO best practice, sourced daily from the SEMrush blog and Search Engine Journal. Each entry cites its source and date. This document is read by Sentinel's Site-Check routine to decide what changes to make to web-ly.co.uk — treat entries here as the current source of truth for on-page/technical SEO practice.

---

## November 2026

### Google's November 2026 Core Update Starts Rolling Out
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-november-2026-core-update/596614/
**Date:** 2026-11-10

Google began rolling out its third core update of 2026 worldwide, in all languages. It says the rollout may take up to two weeks, so it should finish around 24 November. Google gave no specific aims beyond better surfacing relevant, satisfying content. Its advice is to wait until the rollout ends, then compare at least a full week afterwards with a week before it began.

**Why it matters:** Hold off on any traffic diagnosis for web-ly.co.uk and client sites until the update is marked complete on the Search Status Dashboard. Note that the comparison window will overlap Black Friday, which may distort figures for seasonal or commercial pages.

### Google Gemini Business Profile Tools Are Coming To Workspace
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-gemini-business-profile-workspace-2/596120/
**Date:** 2026-11-06

Google says a verified Business Profile can now be linked to Gemini through a Workspace account, though its help page still contradicts this. The Gemini help page no longer excludes the EEA and UK. Linking is still limited to one profile per owner or manager, so agency logins that manage several clients cannot use it yet. Maps profiles with chat enabled now show a Message button (WhatsApp or text), and owners can set hours by describing them in plain language in some regions.

**Why it matters:** Check whether the Gemini link now works for The Fresh Step's Business Profile from a UK account. Test any Message/chat button on client profiles before the busy pre-Christmas period.

### Google Explains How Redirects Affect Ranking Signals
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-explains-how-redirects-affect-ranking-signals/595967/
**Date:** 2026-11-05

Gary Illyes and Cherry Prommawin explained that both 301 and 302 redirects help Google cluster related URLs. Only a 301 acts as a canonical signal and moves ranking signals to the new URL. With a 302, Google keeps showing the old URL. 308 and 307 are the modern permanent and temporary equivalents, and they also keep POST form data. Google prefers server-side redirects to JavaScript or meta-refresh redirects.

**Why it matters:** Use 301 or 308 for every permanent URL change on our sites and client sites, and audit for 302s left behind after migrations. Don't use JavaScript redirects.

### Google Adds Home Service Booking & Quote Links To AI Mode
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-ai-mode-home-services-booking-quote-links/595871/
**Date:** 2026-11-04

AI Mode now shows direct booking and quote links for home-service businesses, through partners such as Angi, Thumbtack, Housecall Pro and Jobber. It is US-only for now. Eligibility rules differ by partner, for example Jobber needs a paid plan and a connected Business Profile at the same address. Google hasn't explained how it picks which businesses to show.

**Why it matters:** This doesn't affect The Fresh Step in the UK yet, but it shows where local service search is going. Keep the Business Profile address, booking flow and reviews in good order so the business is ready if this comes to the UK.

### WebMCP: What it is, why it matters, and what to do now
**Source:** SEMrush — https://www.semrush.com/blog/webmcp/
**Date:** 2026-11-04

WebMCP is a draft W3C browser standard, with Google and Microsoft as spec editors. It lets a site expose actions such as search, booking or form submission as structured tools that AI agents can call. It can be set up with HTML attributes or JavaScript, and it is only in origin trials in Chrome 149+ and Edge 150+. HTTPS is required, and prompt injection is still a risk. Semrush advises auditing your most important user actions now but only testing WebMCP on a small scale.

**Why it matters:** Make sure key forms on client sites (Fresh Step bookings, Horizn sign-ups) have clear labels, validation and reliable flows, since agents need those. Don't rebuild anything for WebMCP until it is stable.

### Google Says It's Okay To Block Some JavaScript Resources With Robots.txt
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-says-its-okay-to-block-some-javascript-resources-with-robots-txt/595736/
**Date:** 2026-11-03

John Mueller said you can stop Googlebot rendering an element, such as an age-verification pop-up, by blocking the script that loads it in robots.txt. Blocking the third-party domain that serves it also works. The condition is that the page must still work properly without that resource. He advised against blocking a script that also handles other important jobs.

**Why it matters:** For gameassistant.co.uk (age gates, consent pop-ups) it is acceptable to block single-purpose pop-up scripts. Check with the URL Inspection live test that the page still renders properly.

### Google Lighthouse Update Changes How PageSpeed Insights Simulates Loading
**Source:** Search Engine Journal — https://www.searchenginejournal.com/pagespeed-insights-scores-lighthouse-update/595698/
**Date:** 2026-11-02

PageSpeed Insights now runs Lighthouse 13.6.0, which simulates First Contentful Paint (FCP) and Largest Contentful Paint (LCP) differently. Scores often go up on pages that haven't changed, especially JavaScript-heavy ones. The Agentic Resource Discovery audit now checks for `ard.json` first. Chrome DevTools gets Lighthouse 13.6 in Chrome 159 on 8 December.

**Why it matters:** Don't claim credit for a PSI score jump in client reports unless both runs used the same Lighthouse version. Base performance reporting on field data (CrUX) rather than lab scores.

---

## October 2026

### Google Recommends Using Custom 404 Error Pages
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-recommends-using-custom-404-error-pages/594908/
**Date:** 2026-10-29

Google said 404s carry no penalty and don't use up crawl budget the way server errors do. Fixing them is a business decision, not an SEO one. Only redirect a removed page if a genuine like-for-like replacement exists. Otherwise return a 404 or 410, and never send dead pages to the homepage as a catch-all. A good custom 404 page has a friendly message, a search box and links to main sections.

**Why it matters:** Stop redirecting retired pages to the homepage on client sites. Make sure each site has a helpful custom 404 that still returns a real 404 status.

### Pages AI Cited Got Straight To The Answer More Often, Data Shows
**Source:** Search Engine Journal — https://www.searchenginejournal.com/ai-cited-pages-more-often-got-straight-to-the-answer/594781/
**Date:** 2026-10-28

An agency study of about 193,500 answers from ChatGPT, AI Mode and AI Overviews found that cited pages opened with a direct answer more often than pages that weren't cited (23% v 14%), and much more often than Google top-10 pages the AI never retrieved. Tables, recent dates, prices and first-hand experience were also linked with citation. The data shows correlation, not cause, and it comes from a firm that sells GEO services.

**Why it matters:** Put the direct answer near the top of Game Assistant guides and Horizn help pages, then the detail. Treat this as a hypothesis to test, not a rule.

### Poisoned SERPs: An update on Google ranking data in Semrush
**Source:** SEMrush — https://www.semrush.com/blog/poisoned-serps/
**Date:** 2026-10-27

Semrush says Google appears to have changed how it answers some automated searches, so trackers can receive results that look normal but differ from what real users see. This has been widely linked to Google limiting large-scale scraping, though Google hasn't commented. Semrush says it now filters clearly invalid results and re-collects suspect data. It tells users to check odd ranking swings against Search Console.

**Why it matters:** Use Search Console impressions and clicks as the main source for client reporting. Treat sudden third-party rank-tracker drops as unconfirmed until GSC shows the same thing.

### Google Updates Spam Guide For Shared Pages, Generated Content & Apps
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-indexing-advice-shareable-pages-spam-guide/594451/
**Date:** 2026-10-26

Google's spam guidance has a new section saying that pages users create for sharing, collaboration or utility should be kept out of the index by default. The site owner can face action if users publish spam on them. Google recommends noindex or a robots.txt block. SEJ points out that a page blocked in robots.txt can still be indexed and that its noindex tag will never be seen. Google also suggests watching Search Console for sudden jumps in indexed pages or impressions.

**Why it matters:** If any client site has user-generated or shareable pages (for example Horizn progress or share links, or Game Assistant comments or profiles), give them noindex and leave them crawlable so Google sees the tag. Set alerts for spikes in indexed pages.

### Google Reminds Sites To Serve A 503 During PHP Patch Downtime
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-reminds-sites-to-serve-503s-during-server-downtime/593873/
**Date:** 2026-10-21

For planned downtime, Google says to return a 503 (ideally with Retry-After), and for no more than a day or two, or URLs may drop out of the index. Don't let requests time out, and don't serve 404s, 500s or error pages with a 200 status. Robots.txt should keep returning normally. Mueller noted the 503 can come from the CDN or DNS level if PHP itself is down.

**Why it matters:** Set up a CDN-level 503 maintenance mode for web-ly.co.uk and client sites before the next maintenance window, and keep robots.txt out of it.

### Google Says Why Site Migrations Can Exceed 4 Months
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-says-why-site-migrations-can-exceed-4-months/592757/
**Date:** 2026-10-13

Mueller said a change of domain can sometimes take more than four months to fully process. In one case, Google went back to showing the old domain after an apparent recovery. He advised submitting a Change of Address for both the www and non-www versions. SEJ adds checks for hard-coded old URLs, redirect chains, registrar redirects that lose paths, and sitemaps still listing the old domain.

**Why it matters:** Add Change of Address for both hostnames to the Webly migration checklist, plus checks for redirect paths and sitemaps. Tell clients a migration may need monitoring for six months or more.

### Google Completes September 2026 Spam Update After Nearly 14 Days
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-september-2026-spam-update-complete/592283/
**Date:** 2026-10-08

The September 2026 spam update ran from about 24 September to 8 October, far longer than earlier 2026 spam updates. Google didn't say what it targeted. Rank trackers showed swings from 26 September that real users didn't see. Sites that have been hit may take months to recover after fixing problems.

**Why it matters:** Use 24 Sep to 8 Oct as a fixed comparison window in client Search Console reviews. Only investigate drops that last several days in both impressions and clicks.

### Google AI Overviews now appear for most major brands
**Source:** SEMrush — https://www.semrush.com/blog/ai-overviews-appearing-for-major-brands/
**Date:** 2026-10-06

Third-party data (DemandSphere, Ahrefs) shows AI Overviews on more than 80% of tracked branded queries by late September, up from around 26% at the start of the month. Google hasn't announced a change, and the rate has moved around. Semrush advises comparing branded-query CTR in Search Console for a week before and after AI Overviews appeared, and checking what the overview says about the brand while signed out.

**Why it matters:** Check what AI Overviews say for "The Fresh Step", "Horizn" and "Game Assistant" brand searches, and keep the pages they cite accurate. Watch branded CTR, not just rankings.

### Google Explains The "Couldn't Fetch" Sitemap Errors
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-explains-couldnt-fetch-sitemap-errors/592040/
**Date:** 2026-10-06

Martin Splitt and John Mueller said a "couldn't fetch" message for a valid sitemap can have three causes: server load, low crawl demand (often linked to how Google sees the site's quality), or Google simply not needing the sitemap. Mueller said Google may start using it once site quality improves.

**Why it matters:** If a client sitemap shows "couldn't fetch", first check server logs for 5xx errors, then treat it as a possible sign of low site quality rather than a sitemap fault.

### Local SEO: What is it & how to do it
**Source:** SEMrush — https://www.semrush.com/blog/what-is-local-seo/
**Date:** 2026-10-05

This updated local SEO guide says AI tools (AI Mode, ChatGPT, Perplexity) now answer many "near me" searches by naming specific businesses. It says they favour businesses whose details match across Google Maps, Yelp, Facebook and the business's own site. Consistent name, address and phone details are presented as a signal of entity clarity for both Google and AI. It also recommends tracking local rankings by town or postcode area, not nationally. Parts of the guide promote Semrush tools.

**Why it matters:** Audit The Fresh Step's name, address, phone and service-area details across its Business Profile, its own site and the main directories. Track rankings at town level for the areas it serves.

### Google Shows How Long Crawling, Indexing & Recovery Can Take
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-crawling-indexing-recovery-timing-ranges/591829/
**Date:** 2026-10-04

Gary Illyes gave typical and worst-case timings:
- **Finding new URLs:** around 20 hours
- **Sitemap processing:** about a day, up to 14 days
- **Canonical changes:** 1–3 weeks
- **Title and snippet changes:** 1–2 days
- **Site moves:** 1–3 months, sometimes a year or more
- **Recovery after a core update:** typically 3–6 months

These are reference points, not guarantees, and delays build on each other from stage to stage.

**Why it matters:** Use these ranges to set client expectations in Webly proposals and reports, especially for migrations and recovery work.

### Google Adds Fake Author Warning To Helpful Content Guidance
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-fake-author-warning-site-owner-guidance/591806/
**Date:** 2026-10-02

Google's people-first content guidance now warns against misleading authorship, such as AI-generated headshots, invented names or false credentials. It calls this a sign of a low-quality page. The quality rater guidelines already told raters to give such pages the Lowest rating.

**Why it matters:** Check that every byline and author page on Game Assistant and client blogs belongs to a real person with accurate credentials. Remove any invented personas.

### Google Tells Sites To Fact-Check AI Content Before Publishing
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-fact-check-ai-content-before-publishing/591782/
**Date:** 2026-10-01

Google's guidance on generative AI content now says AI output can contain errors and hallucinations, and that checking it by hand before publishing is critical. This applies to metadata as well: titles, meta descriptions, structured data and alt text. The warning against scaled content abuse is still there.

**Why it matters:** Add a documented human fact-check step, covering metadata and schema too, to any AI-assisted writing on Webly and client sites.

---

## September 2026

### Google releases September 2026 spam update
**Source:** SEMrush — https://www.semrush.com/blog/google-spam-update-september-2026/
**Date:** 2026-09-29

This was Google's fourth spam update of 2026 and the first since the site reputation abuse policy changed on 28 August. Google didn't link the two or say what the update targeted. Rankings were already moving on 23 September, the day before the announcement. Semrush advises treating the rollout as a monitoring period and checking whether competitors moved too.

**Why it matters:** Before blaming a client's drop on a spam update, compare against competitors and against visibility outside Google. Then review the spam policies.

### 10 SEO best practices for Google and AI search
**Source:** SEMrush — https://www.semrush.com/blog/seo-best-practices/
**Date:** 2026-09-28

This guide covers SEO for both Google and AI search, in three layers:
- **Access:** indexing, performance, and managing search and AI-training crawlers separately in robots.txt.
- **Trust:** E-E-A-T (experience, expertise, authoritativeness, trust), original data, accurate schema and third-party mentions. It cites research finding about 85% of brand mentions in AI search come from third-party pages.
- **Measurement:** rankings plus AI mentions, citations and AI referral traffic. GA4 now has a default AI Assistant channel.

**Why it matters:** Use it as a checklist for Webly client audits. Set up GA4's AI Assistant channel reporting for all client properties, and put effort into earning reviews and mentions on third-party sites.

### Google Search Console Adds Multimodal Filter For Image-Based Searches
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-search-console-multimodal-filter/590781/
**Date:** 2026-09-24

Search Console's Performance report has a new "multimodal" filter under Web search. It covers image-based searches such as Lens, Circle to Search and image uploads, and shows page-level data but no queries. It is coming to the generative AI report too. The rollout is gradual, and Google hasn't said whether past data is included.

**Why it matters:** Check the multimodal split for Fresh Step (trainer before-and-after photos) and Game Assistant (game screenshots) once it appears. Use it to decide where image optimisation is worth the effort.

### Cloudflare Lets Sites Disallow AI Training Without Blocking Googlebot
**Source:** Search Engine Journal — https://www.searchenginejournal.com/cloudflare-lets-sites-disallow-ai-training-without-blocking-googlebot/589559/
**Date:** 2026-09-15

Cloudflare's new Disallow AI Training setting adds a no-training preference to robots.txt but lets Googlebot, Applebot and Bingbot keep crawling for search. Its "Block" option now blocks those crawlers completely, search included. The older Block AI Bots and Managed Robots.txt features are being retired. Google's training opt-out is still Google-Extended, and AI Overviews/AI Mode are controlled separately in Search Console.

**Why it matters:** For any client site on Cloudflare, check which bot setting is on so that search crawlers aren't blocked by mistake. Choose the training opt-out on purpose, not by default.

### Google Adds Post View Counts To Business Profiles
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-business-profile-post-view-counts/589128/
**Date:** 2026-09-10

The Business Profile dashboard now shows view counts for posts (updates, offers, events) from the last 18 months, combined across Search and Maps. The data isn't in the API yet, and Google hasn't defined what counts as a view.

**Why it matters:** Use post views to judge which Fresh Step posts and offers get seen, and report them as a rough guide rather than unique reach.

### Google Says Old Low-Value Pages May Affect Site Recovery
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-says-old-low-value-pages-may-affect-site-recovery/588837/
**Date:** 2026-09-08

Mueller said Google's systems may keep judging a site by its old, low-value programmatic pages even after they have been changed. Recovery takes time and real effort. Adding more generated text to thin pages won't fix it, and removing or rewriting them doesn't trigger recovery straight away.

**Why it matters:** Don't create thin template-generated pages for client sites (for example location-by-location pages for Fresh Step or bulk game-stub pages for Game Assistant). Where they already exist, consolidate or improve them properly.

---

## August 2026
### Google Search Console AI Reports Rolled Out Worldwide
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-search-console-ai-reports-rolled-out-worldwide/587836/
**Date:** 2026-08-31

The generative AI performance reports in Search Console, which show AI Overviews and AI Mode impressions by page, country and date, are now available to all sites worldwide. They have no click data. Sites with low AI exposure may see no report. A separate property-level setting can opt a site out of Search AI features without affecting AI training (which Google-Extended controls). The UK CMA expects Google to provide click data and page-level controls by March 2027.

**Why it matters:** Add AI impressions to monthly client reports. Don't use the AI opt-out toggle without first reviewing these numbers with the client.

### Google Updates Site Reputation Abuse (Parasite SEO) Policy
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-updates-site-reputation-abuse-policy-removes-penalties-in-eea/587423/
**Date:** 2026-08-28

From 30 August, Google is phasing out site reputation abuse manual actions for users in the EEA. Elsewhere, manual actions now hit only the section that breaks the policy. Google looks at four factors: whether the third-party content's design matches the host site, the content's quality, its stated or implied authorship, and whether it is duplicated on other sites. Properly integrated third-party content, such as edited freelance work, is unlikely to be actioned.

**Why it matters:** The UK isn't in the EEA, so section-level manual actions should still apply to UK sites (an inference; the article doesn't mention the UK). Any guest or sponsored content on Game Assistant must be edited, attributed and in keeping with the rest of the site.

### Google releases August 2026 spam update: What marketers need to know
**Source:** SEMrush — https://www.semrush.com/blog/google-august-2026-spam-update/
**Date:** 2026-08-26

Google's third spam update of 2026 ran from 18 to 21 August. It followed policy expansions earlier in the year covering back-button hijacking and attempts to manipulate AI answers. Google hasn't said whether the update targeted manipulation of AI features. Semrush advises pinning down the timing, which search surface was affected and how competitors moved before blaming the update.

**Why it matters:** Make sure no client site uses back-button hijacking or content written to game AI answers. Log 18–21 August as a known update window in reporting.

### Google Answers If Some Sites Can Ignore GEO And Just Focus On SEO
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-answers-if-some-sites-can-ignore-geo-and-just-focus-on-seo/586737/
**Date:** 2026-08-24

Mueller said nothing special is needed to appear in Google's AI-generated answers. They draw on the normal search index, using the top results for the query and for related "fan-out" queries. SEJ also notes that llms.txt files, which many plugins now generate, aren't used by any search engine or AI chat tool.

**Why it matters:** For Google's AI features, keep putting effort into core SEO on Webly and client sites rather than separate "GEO" work. Don't sell or prioritise llms.txt as a ranking tactic.


### AI Assistants Are Choosing Local Businesses For Your Customers
**Source:** Search Engine Journal — https://www.searchenginejournal.com/ai-assistants-are-choosing-local-businesses-for-your-customers/585275/
**Date:** 2026-08-17

Customers asking an AI assistant for a local recommendation now get a short pre-filtered shortlist rather than a page of options to browse themselves, so AI assistants are effectively doing the comparison shopping customers used to do on their own. Two signal categories decide inclusion: authority signals (accuracy, completeness, and consistency of listings) and engagement signals (reviews, owner responses, Q&A activity, and fresh content).

**Why it matters:** Because the AI shortlist is short, a listing inconsistency that once only dinged rankings can now knock web-ly.co.uk or a client entirely out of consideration — prioritize keeping business info identical across sources and available as crawlable text on-site, not just in images or JS-rendered widgets.

### AI Referrals Are Recreating The Oldest Mistake In Conversion Optimization
**Source:** Search Engine Journal — https://www.searchenginejournal.com/ai-referrals-are-recreating-the-oldest-mistake-in-conversion-optimization/584331/
**Date:** 2026-08-05

AI chatbots frequently cite deep, specific pages as evidence but then send the actual click-through to a site's homepage rather than the cited page, creating an intent mismatch — an estimated 29% of AI referral traffic lands on internal site-search results pages instead of the specific answer. The piece recommends running your top 10 customer queries through your own on-site search to see what a first-time AI-referred visitor would actually find.

**Why it matters:** Test web-ly.co.uk's on-site search (if present) and key entry pages against real customer questions — if AI tools are citing a specific service/FAQ page but funneling clicks to the homepage or a weak search results page, that mismatch quietly kills conversions from otherwise well-qualified AI-referred visitors.

### Google Recommends Using 304 Status Code To Conserve Crawl Budget
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-recommends-using-304-status-code-to-conserve-crawl-budget/584543/
**Date:** 2026-08-03

Google recommends serving an HTTP 304 Not Modified response when a page hasn't changed since the last crawl, so Googlebot reuses its cached copy instead of re-downloading the page. Google also clarified that different crawlers (Googlebot, Googlebot-Image, etc.) share one total crawl-budget allowance, so heavy image/asset crawling can crowd out crawling of your actual pages.

**Why it matters:** Configure the server/CMS to return 304s for unchanged pages (via ETag/Last-Modified support) rather than always 200-ing full content — this preserves crawl budget on a small site and ensures fresh pages get crawled sooner.

### Google's Documentation Refresh Offers Ideas For SEO Content Updates
**Source:** Search Engine Journal — https://www.searchenginejournal.com/googles-documentation-refresh-offers-seo-lessons-on-content-updates/584464/
**Date:** 2026-08-03

Google's own refreshed crawl-budget documentation models good content-update practice: replace vague language with specific statements, cut unnecessary caveats, and present ideas in a logical order rather than introducing conflicting or redundant explanations. The lesson generalizes beyond Google's docs to any page being refreshed for clarity.

**Why it matters:** When rewriting or refreshing existing site copy, prioritize precision and a single clear line of reasoning per section — this helps both human readers and AI systems parse the page correctly, and reduces the kind of internal contradiction Google flags elsewhere as a quality problem.

### Report That Cloudflare AI Bot Blocking Prevents Googlebot From Indexing Sites
**Source:** Search Engine Journal — https://www.searchenginejournal.com/report-that-cloudflare-ai-bot-blocking-prevents-googlebot-from-indexing-sites/584673/
**Date:** 2026-08-04

Cloudflare's AI-bot-blocking feature can inadvertently block "mixed-purpose" crawlers that do both AI training and legitimate search indexing, returning HTTP 403 to Googlebot when it tries to fetch sitemaps or pages. The rollout of stricter default blocking is scheduled for September 15, 2026.

**Why it matters:** If the site sits behind Cloudflare (or any CDN/WAF with AI-bot-blocking toggles), verify Googlebot and Bingbot are explicitly allow-listed before any bot-blocking rule changes take effect, and re-test with Search Console's URL Inspection tool after any CDN security config change.

### Reviews, Reputation & Listings: The Local Signals AI Now Reads
**Source:** Search Engine Journal — https://www.searchenginejournal.com/reviews-reputation-listings-the-local-signals-ai-now-reads/583795/
**Date:** 2026-08-03

AI assistants and AI Overviews now lean on the same signals that power local search rankings — consistent business listings and review content — to decide which local businesses to describe or recommend. The piece recommends keeping name, address, phone, hours, categories, and attributes identical across Google Business Profile, Apple Business Connect, Bing Places and other directories, and encouraging reviews that mention specific services or location details rather than just a star rating.

**Why it matters:** Run a NAP consistency check across every directory/listing web-ly.co.uk (and client sites) appear on, and nudge clients toward reviews that name specific services rather than generic praise — AI systems reportedly extract more from descriptive review text than from star ratings alone.

---

## July 2026

### Google May Treat Search Box Pages As A Site Quality Issue
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-may-treat-search-box-pages-as-a-site-quality-issue/584419/
**Date:** 2026-07-31

Auto-generated internal search-results pages (e.g., `/?s=query`) that get crawled and indexed can be treated by Google as a site-quality issue, similar to spam-filled or hacked-content patterns, and can create infinite crawl loops. Google's guidance is to block these dynamically-generated pages broadly via robots.txt rather than indexing them.

**Why it matters:** Confirm robots.txt disallows all variants of internal search/result query parameters on web-ly.co.uk so they never get indexed — this avoids wasted crawl budget and a potential quality-signal penalty.

### Google's Mueller: Fix Conflicting Metadata, Don't Test It
**Source:** Search Engine Journal — https://www.searchenginejournal.com/googles-mueller-fix-conflicting-metadata-dont-test-it/584055/
**Date:** 2026-07-29

When metadata conflicts across a page's raw HTML, its rendered content, and any feed/structured-data source (e.g., contradictory availability or pricing info), John Mueller's advice is to fix the inconsistency at the source rather than experiment to see which version Google ends up using.

**Why it matters:** Whenever schema/structured data is added to a page, cross-check it against the visible on-page text so the two never disagree — treat any mismatch as a bug to fix immediately, not an edge case to test.

### Google's Illyes Unsure On Shifting unavailable_after Dates
**Source:** Search Engine Journal — https://www.searchenginejournal.com/googles-illyes-unsure-on-shifting-unavailable_after-dates/584064/
**Date:** 2026-07-29

Google's Gary Illyes said he isn't certain whether repeatedly pushing forward the `unavailable_after` meta tag date on renewed or recurring listings causes any problems — his "gut feeling" is that it's fine, but he noted Google still needs to recrawl the page to actually detect the changed date.

**Why it matters:** If web-ly.co.uk or a client site uses `unavailable_after` on time-limited listings or offers, don't assume repeatedly extending the date is risk-free without verification — request re-crawling via Search Console after changing it rather than relying on it updating silently.

### Google On SEO Impact Of URLs Injected By CMS Platforms
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-on-seo-impact-of-urls-injected-into-html-by-cms-platforms/584037/
**Date:** 2026-07-28

Mueller confirmed that internal, platform-generated URLs some CMSs inject into the HTML (database identifier links that are already blocked by robots.txt) have no SEO impact and don't need to be removed or edited, since they're an internal CMS mechanism outside the site owner's control anyway.

**Why it matters:** Don't burn time trying to "clean up" CMS-internal boilerplate links that are already robots.txt-blocked — verify they're blocked, then leave them; focus effort on URLs that are actually crawlable and indexable.

### Google SEO Test Shows What Happens In 5-Second Rendering Window
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-seo-test-shows-what-happens-in-5-second-rendering-window/583878/
**Date:** 2026-07-28

Independent testing debunked the popular myth that Google's Web Rendering Service has a hard 5-second cutoff for JavaScript rendering; Google's renderer uses a virtual clock that can pause during network requests, so rendering can legitimately continue well past 5 seconds.

**Why it matters:** Don't over-engineer pages purely to "beat a 5-second render deadline" — instead focus on making sure JS-rendered content actually resolves correctly and loads real content, which is the thing Google's renderer is actually checking.

### Why Data Integrity Is The New Technical SEO: From Crawling To Trust
**Source:** Search Engine Journal — https://www.searchenginejournal.com/why-data-integrity-is-the-new-technical-seo-from-crawling-to-trust/582189/
**Date:** 2026-07-28

Argues that ensuring machines can accurately interpret a site — not just crawl it — is now core technical SEO. Recommends a practical sequence: stabilize entity identifiers with `sameAs` links to authorities like Wikidata, test how tools like NLWeb interpret your content, audit product feeds if you sell online, and only then experiment with emerging protocols like WebMCP.

**Why it matters:** Adding a `sameAs` schema link from web-ly.co.uk's Organization markup to an authoritative profile (e.g. a verified Wikidata or LinkedIn entity) is a low-effort, concrete step that reduces ambiguity about who Web-ly is, before investing time in speculative AI-agent protocols.

### Indexed Claude Chats Show Why Disallow Is Not Noindex
**Source:** Search Engine Journal — https://www.searchenginejournal.com/indexed-claude-chats-show-why-disallow-is-not-noindex/583852/
**Date:** 2026-07-27

Pages blocked only by robots.txt `disallow` can still end up indexed (showing as a bare URL with no snippet) if other pages link to them, because a robots.txt block prevents crawling but not indexing. A `noindex` meta tag or header only works if the crawler is actually allowed to fetch and read the page.

**Why it matters:** For any page that must never appear in search results (e.g., thank-you pages, internal tools, staging remnants), use `noindex` and make sure robots.txt is NOT blocking that same URL — blocking and noindexing the same page at once defeats the noindex.

### Google May Be Penalizing AI-Generated Content As Thin Content
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-may-be-penalizing-ai-generated-content-as-thin-content/583773/
**Date:** 2026-07-27

Google issued a manual action against a large forum's thread content for "thin content with little or no added value" — widely attributed to an AI chatbot that had auto-posted over 111,000 answers since 2023. The action underscores that community/UGC-style content is expected to reflect genuine human experience, not bulk AI-generated responses.

**Why it matters:** Avoid publishing bulk AI-generated pages/answers without meaningful human review or added expertise — any FAQ, blog, or help-content section should read as genuinely useful and human-vetted, not templated filler.

### Google Expands Review Guidelines And Warns Of Manual Actions
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-expands-review-guidelines-and-warns-of-manual-actions/583674/
**Date:** 2026-07-27

Google expanded its review-content guidelines and warned of manual actions for three specific violations: reviews not based on genuine product/service experience, and incentivized reviews (paid, discounted, or free-product) that don't clearly disclose the relationship.

**Why it matters:** If web-ly.co.uk publishes or aggregates client testimonials/reviews, make sure they read as genuine first-hand accounts and that any incentivized review is clearly labelled — this affects eligibility for review-related rich results and general trust/E-E-A-T signals.

### Google Says Why It May Ignore Robots.txt And Negatively Impact SEO
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-says-why-it-may-ignore-robots-txt-and-negatively-impact-seo/583475/
**Date:** 2026-07-25

Reinforces that `noindex` meta tags, not robots.txt, are the correct tool to keep unwanted pages out of search. Separately, Google flagged a common robots.txt bug: a specific `user-agent: googlebot` rule block will fully override a broader `user-agent: *` block for Googlebot, so an incomplete googlebot-specific section can accidentally leave pages crawlable that the wildcard rule meant to block.

**Why it matters:** Audit the robots.txt file for any Googlebot-specific (or other bot-specific) `user-agent` blocks and confirm they contain every disallow rule the wildcard block has — a partial bot-specific section silently overrides, rather than adds to, the general rules.

### AI Overviews Now Answer Most Local Searches – How To Get Your Business Cited
**Source:** Search Engine Journal — https://www.searchenginejournal.com/ai-overviews-now-answer-most-local-searches-how-to-get-your-business-cited/580757/
**Date:** 2026-07-22

With AI Overviews now appearing in a majority of local searches, this piece recommends rebuilding location pages around structured, fact-dense content: tables listing NAP/hours, local testimonials, market-specific FAQs, real landmark photos with descriptive alt text, and a dedicated pricing/cost guide, plus quarterly directory-consistency audits.

**Why it matters:** When building or refreshing local/service pages for web-ly.co.uk or client sites, use a structured, table-based format for hours/NAP/pricing rather than prose paragraphs — this is what gets cited most reliably by both classic local pack results and AI Overviews.

### Why Your Pages Are Stuck In Crawled-Currently Not Indexed & What To Do About It
**Source:** Search Engine Journal — https://www.searchenginejournal.com/why-your-pages-are-stuck-in-crawled-currently-not-indexed-what-to-do-about-it/582585/
**Date:** 2026-07-20

For pages stuck in Search Console's "Crawled – currently not indexed" state, first rule out technical rendering problems, then treat it as a content-quality issue: add personal experience, original research, or unique knowledge so the page is substantially more valuable than existing content already ranking for the same topic, rather than a rewrite of what competitors already publish.

**Why it matters:** Any web-ly.co.uk page showing this status in Search Console should get a content pass adding something genuinely original (case specifics, real data, first-hand process detail) before assuming it's a technical bug.

### "Are You A Bot" Screens Can Get Your Pages Dropped By Google
**Source:** Search Engine Journal — https://www.searchenginejournal.com/are-you-a-bot-screens-can-get-your-pages-dropped-by-google/582801/
**Date:** 2026-07-19

Bot-detection/CAPTCHA-style security screens can get indexed by Google in place of the real page content if Googlebot gets served the challenge page instead of the actual content. Check Search Console's Page Indexing report for duplicate-content flags and use URL Inspection to see what Google actually rendered; if it's the bot-check screen, the CDN/security-service configuration needs fixing, followed by a "Validate Fix" request.

**Why it matters:** If web-ly.co.uk uses any bot-protection/CDN security layer (Cloudflare, etc.), periodically URL-Inspect key pages to confirm Googlebot sees real content, not a challenge screen — this is an easy, invisible way to lose indexing entirely.

### Google's Mueller On First Link Priority & Link Obfuscation
**Source:** Search Engine Journal — https://www.searchenginejournal.com/googles-mueller-on-first-link-priority-link-obfuscation/582316/
**Date:** 2026-07-14

Mueller advised against hiding or removing homepage links purely to manipulate which anchor text Google associates with a target page. Instead, use CSS or JavaScript to visually reorder navigation/link elements while keeping every link intact in the HTML — that preserves normal link semantics without the risk that comes from broken or obfuscated markup.

**Why it matters:** When restructuring navigation or internal links for design reasons, reorder visually rather than deleting/hiding links in markup — internal link structure should stay complete and crawlable even as layout changes.

### Why Scaled AI Content Fails: Google's Crawl Economics Explained
**Source:** Search Engine Journal — https://www.searchenginejournal.com/scaled-ai-content-often-fails-googles-crawl-economics-explain-why/581325/
**Date:** 2026-07-14

Explains that Google allocates crawl budget based on perceived value, and mass-produced thin AI content gets throttled and de-indexed — often within 75–140 days — once it fails to earn clicks or links, with the most aggressive cases triggering "Scaled Content Abuse" manual actions.

**Why it matters:** Avoid batch-publishing AI-drafted pages on web-ly.co.uk without editing them for genuine value — pages need real engagement signals (links, clicks) to survive long-term indexing, not just initial publication.

### Google's Mueller Flags A Case On Why LCP Fixes Miss the Target
**Source:** Search Engine Journal — https://www.searchenginejournal.com/googles-mueller-flags-a-case-on-why-lcp-fixes-miss-the-target/581413/
**Date:** 2026-07-02

A Google case study showed LCP optimization often fails because developers optimize the wrong element. Concrete fixes: remove CSS transitions from top-of-page sections so the browser can detect the final layout immediately; remove `loading="lazy"` from the actual above-the-fold LCP image; and add `fetchpriority="high"` to the real LCP candidate so the browser prioritizes it.

**Why it matters:** Before tuning Core Web Vitals, confirm in Chrome DevTools/PageSpeed Insights which specific element Google is measuring as LCP on each key page, then apply `fetchpriority="high"` to it and make sure it's never lazy-loaded or gated behind a CSS transition.

### Google Ends Cache-Served AMP Pages In Search
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-ends-cache-served-amp-pages-in-search/581405/
**Date:** 2026-07-02

Google now routes searchers directly to a site's own AMP pages instead of serving them through Google's AMP cache/viewer. AMP content still ranks exactly like any other page — this only changes the delivery mechanism, not ranking.

**Why it matters:** No action needed if web-ly.co.uk doesn't use AMP; if it ever does, AMP cache/signed-exchange configuration can be retired without any ranking risk — keeping AMP is now purely a technical/business choice, not an SEO requirement.

### Lighthouse Fails Your Llms.txt Without Markdown Links
**Source:** Search Engine Journal — https://www.searchenginejournal.com/lighthouse-fails-your-llms-txt-without-markdown-links/577590/
**Date:** 2026-07-03

Chrome's new Lighthouse "Agentic Browsing" audit requires an `llms.txt` file to use markdown link syntax (`[text](url)`) rather than plain-text URLs to pass, even though the file itself is served as plain text — a five-character formatting fix turned a failing audit into a passing one.

**Why it matters:** If web-ly.co.uk ever adds an `llms.txt` file, format every link inside it with proper markdown syntax rather than bare URLs — otherwise it can fail automated readiness checks despite being technically present and readable.

### Ask An SEO: Should I Block AI Crawlers Or Measure Their Value First?
**Source:** Search Engine Journal — https://www.searchenginejournal.com/ask-an-seo-should-i-block-ai-crawlers-or-measure-their-value-first/580005/
**Date:** 2026-07-02

Rather than blanket-blocking or blanket-allowing AI bots, recommends building a simple decision matrix per crawler — weighing referral traffic, citations, brand mentions, data sensitivity, and infrastructure cost — to sort each one into "Keep," "Monitor/Restrict," or "Block," reviewed quarterly since bot value shifts over time.

**Why it matters:** Before adding blanket AI-bot blocks to web-ly.co.uk's robots.txt, check server logs for which AI crawlers actually send referral traffic or citations first — a quarterly review beats a one-off decision given how fast this space changes.

### What is schema markup? And how to add it to your site
**Source:** SEMrush — https://www.semrush.com/blog/schema-markup/
**Date:** 2026-07-30

Walks through choosing an appropriate schema type (Product, Article, LocalBusiness, etc.), generating the JSON-LD via manual coding, AI tools, or a CMS/plugin, adding it to the page HTML, and validating it with Google's Rich Results Test before it goes live.

**Why it matters:** Before adding or editing structured data on web-ly.co.uk, run every change through the Rich Results Test — invalid or mismatched schema is worse than none, per Google's own guidance on conflicting metadata above.

### 13 Advanced SEO techniques & strategies for 2026
**Source:** SEMrush — https://www.semrush.com/blog/advanced-seo/
**Date:** 2026-07-27

Recommends optimizing pages for fast "time to value" by placing the direct answer near the top of the page and directly under headings rather than burying it in long lead-ins, using structured data to earn rich snippets, and keeping Core Web Vitals within target (LCP under 2.5s) since it directly affects ranking.

**Why it matters:** Audit key landing/service pages on web-ly.co.uk to ensure the core answer/value proposition appears immediately under the H1/H2, not several paragraphs in — this helps both scanning users and AI summarizers extract the key point quickly.

### Content optimization: 20 tactics to boost SEO & AI visibility
**Source:** SEMrush — https://www.semrush.com/blog/content-optimization/
**Date:** 2026-07-30

Frames optimizing for readers and for search/AI systems as the same task: match search intent by checking what top-ranking pages actually cover, close subtopic gaps via SERP analysis, tighten on-page elements (title tags, meta descriptions, heading hierarchy, internal links), and structure content to directly answer queries for featured snippets/AI Overviews. Also recommends schema markup plus author bios and credible sources to support both rankings and AI citation.

**Why it matters:** When refreshing an existing web-ly.co.uk page, run through this as a single checklist — intent match, subtopic coverage, on-page tags, direct-answer structure, and schema — rather than treating "write for people" and "write for search/AI" as separate passes.

### Keyword mapping for SEO: Guide + free template
**Source:** SEMrush — https://www.semrush.com/blog/keyword-mapping/
**Date:** 2026-07-27

Recommends clustering related keywords into topic groups, assigning each cluster to an existing page ("to optimize") or a content gap ("to create"), then naturally working the cluster's keywords into titles, headings, and body copy plus internal links with descriptive anchor text. Recommends reviewing and updating the map quarterly.

**Why it matters:** Build (or update) a simple keyword map for web-ly.co.uk's core pages so each page owns a distinct topic/keyword cluster — this both prevents the cannibalization described below and gives a clear basis for internal linking between related pages.

### What are backlinks in SEO & how do I get them?
**Source:** SEMrush — https://www.semrush.com/blog/what-are-backlinks/
**Date:** 2026-07-22

Details seven concrete backlink methods: create genuinely citable resources, find and replace broken links on other sites with your own, respond to journalist requests (e.g. HARO), run digital PR around original data, guest post on relevant sites, mine competitor backlink profiles for replicable placements, and use existing business relationships. Stresses editorial, topically-relevant links over link schemes, which Google penalizes.

**Why it matters:** Prioritize genuinely earned, relevant backlinks over volume for web-ly.co.uk — competitor backlink analysis and existing business/client relationships are the most realistic near-term wins for a small site with limited digital-PR capacity.

### Link building for SEO: What works in 2026
**Source:** SEMrush — https://www.semrush.com/blog/link-building/
**Date:** 2026-07-17

Splits tactics into low-effort "link producers" (outreach for lost/unlinked mentions, competitor backlink analysis, resource-page link building, broken link building) and higher-effort "association producers" (linkable assets, digital PR, becoming a media source, guest blogging, partner links), recommending small businesses start with the former before investing in the latter.

**Why it matters:** For web-ly.co.uk, start with low-effort tactics — check for unlinked brand mentions and broken links pointing to competitor pages that could point to Web-ly instead — before investing time in higher-effort digital PR or guest posting.

### How to do AI search optimization for local businesses
**Source:** SEMrush — https://www.semrush.com/blog/ai-search-optimization-for-local-businesses/
**Date:** 2026-07-15

Recommends combining core local-SEO fundamentals with AI-search tactics: keep Google Business Profile accurate and detailed (NAP data, services, descriptions), maintain consistent listings across industry directories, publish FAQ content answering real customer questions, and add LocalBusiness/Service/FAQPage schema so AI systems can read business details reliably.

**Why it matters:** For web-ly.co.uk and local client sites, keep NAP details identical across Google Business Profile, the website, and any directory listings, and add LocalBusiness schema plus a genuine FAQ section — consistency across these sources is what AI platforms use to decide which local business to recommend.

### Keyword cannibalization: How to find, fix, and prevent it
**Source:** SEMrush — https://www.semrush.com/blog/keyword-cannibalization-guide/
**Date:** 2026-07-14

Recommends identifying pages competing for the same keywords using Search Console, Position Tracking, or site searches, then resolving conflicts via 301 redirects, canonical tags, content differentiation, or re-targeting each page to a distinct keyword. The core preventive practice is building a keyword-to-URL map before publishing so overlaps are caught before pages go live, plus ongoing monitoring.

**Why it matters:** Before adding new pages/blog posts to web-ly.co.uk, check the keyword map to confirm no existing page already targets the same term — merge, redirect, or differentiate rather than letting two pages compete for the same query.

---

## June 2026

### How ChatGPT Actually Picks Sources (I Read The Network Traffic, Not The Outputs)
**Source:** Search Engine Journal — https://www.searchenginejournal.com/how-chatgpt-actually-picks-sources-i-read-the-network-traffic-not-the-outputs/580895/
**Date:** 2026-06-30

Analysis of ChatGPT's actual network requests found it fetches content via commercial scraping pipelines and distinguishes between merely "fetched," "cited," and "mentioned" sources — with data trapped in images or loaded via JavaScript effectively invisible to it.

**Why it matters:** Keep key facts, prices, and specs on web-ly.co.uk as real HTML text rather than inside images or JS-rendered widgets — ChatGPT (and similar tools) cannot parse dynamically-loaded or image-based content and will cite a competitor's plain-text page instead.

### The Absolute Best Way To Write Meta Descriptions
**Source:** Search Engine Journal — https://www.searchenginejournal.com/on-page-seo/optimize-meta-description/
**Date:** 2026-06-30

Meta descriptions should accurately describe what's actually on the page rather than stuffing keywords or using sales copy — per W3C and Google guidance, they should be a plain, honest description usable "in a directory of pages." The recommended method: identify the core question the page answers, then write a straightforward summary of what the visitor will find.

**Why it matters:** Rewrite any keyword-stuffed or overly salesy meta descriptions on web-ly.co.uk into plain, accurate one- or two-sentence summaries of the page's actual content — this affects click-through even where it isn't a ranking factor.

### Why Internal Links Quietly Decay & How To Reclaim The Equity You're Losing
**Source:** Search Engine Journal — https://www.searchenginejournal.com/why-internal-links-quietly-decay-how-to-reclaim-the-equity-youre-losing/579005/
**Date:** 2026-06-29

Internal link equity erodes over time as links point to redirects, get orphaned, or fail to be added when new priority pages launch. Recommends periodically auditing internal PageRank distribution (e.g., with Screaming Frog), updating links that point through redirect chains, deliberately adding contextual links from high-authority pages to priority content, and reviewing internal linking as a standing step of the content-publishing process.

**Why it matters:** Run a periodic internal-link audit on web-ly.co.uk to find links pointing at old/redirected URLs, and make sure new important pages get linked from existing high-authority pages (e.g., the homepage) rather than left to be discovered only via sitemap.

### Google: Meta Descriptions Not Required For SEO. But They're Worthwhile
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-meta-descriptions-not-required-for-seo-but-theyre-worthwhile/580694/
**Date:** 2026-06-29

Google confirmed meta descriptions carry no direct ranking weight and there's no penalty for omitting them, but recommends writing them at least for critical URLs — the homepage and other high-traffic pages — since a good manual description controls the search snippet instead of leaving it to Google's auto-generated one.

**Why it matters:** Prioritize hand-written meta descriptions for web-ly.co.uk's homepage and top service/landing pages first; it's reasonable to leave low-traffic pages without one rather than trying to write descriptions for every URL.

### Google Says X-Frame-Options Matters For SEO
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-says-x-frame-options-matters-for-seo/580126/
**Date:** 2026-06-22

Mueller confirmed the `X-Frame-Options` security header is one of the few security headers with a real SEO effect — it stops other sites from embedding your pages in an iframe and effectively claiming your content/ranking credit. Related headers worth setting include HSTS and X-Content-Type-Options.

**Why it matters:** Verify web-ly.co.uk's hosting/CMS sends an `X-Frame-Options` (or equivalent `frame-ancestors` CSP) header so the site's pages can't be framed and repurposed by another domain.

### Google Tightens Requirements For Domain Migrations
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-tightens-requirements-for-domain-migrations/579781/
**Date:** 2026-06-18

Google's updated domain-migration guidance now requires a Change of Address submission for every domain variant being moved — including all subdomains and both www/non-www versions of the old domain — even variants that were never actively used, and all variants must be verified in Search Console first.

**Why it matters:** If web-ly.co.uk (or a client site) is ever migrated to a new domain, verify and submit Change of Address for every historical subdomain/www variant in Search Console, not just the primary one, before/at cutover.

### Google Explains Why URLs Blocked By Robots.txt Can Still Be Indexed
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-explains-why-urls-blocked-by-robots-txt-can-still-be-indexed/579634/
**Date:** 2026-06-17

Mueller confirmed it's fine to block parameterized/dynamic URLs (his example: add-to-cart links) with robots.txt even if Search Console shows them as "indexed, though blocked by robots.txt" — that status is cosmetic. Practical guidance: remove or `rel="nofollow"` internal links containing those parameters as an added hint, since `noindex` often isn't feasible on such dynamically-generated URLs.

**Why it matters:** Don't panic over "indexed though blocked by robots.txt" warnings in Search Console for parameterized/utility URLs — it's expected behavior, not a fix-it-now bug, so long as robots.txt correctly blocks crawling of them.

### Written For Readers Who Don't Read
**Source:** Search Engine Journal — https://www.searchenginejournal.com/written-for-readers-who-dont-read/579568/
**Date:** 2026-06-17

Argues content needs to deliver real substance rather than relying on formatting or visual decoration to hold attention — the same facts can be presented in a cleaner, more scannable, more machine-readable shape without changing the underlying substance, and that's a legitimate practice as long as the meaning stays the same.

**Why it matters:** When editing site copy, cut decorative filler and restructure the same information into clearer headings/short paragraphs rather than adding length — clarity and scannability matter more than word count for both human skimmers and AI extraction.

### Why Publishing More Content Is Making Your SEO Worse
**Source:** Search Engine Journal — https://www.searchenginejournal.com/why-publishing-more-content-is-making-your-seo-worse/576047/
**Date:** 2026-06-17

Advises consolidating overlapping/fragmented content instead of continuously publishing more thin pages on similar topics — fewer, deeper, more authoritative pages outperform higher page-count with duplicated coverage. Recommends auditing the content ecosystem, merging overlapping pages, and improving structural clarity (headings, segmentation) on what remains.

**Why it matters:** Before adding new blog/service pages to web-ly.co.uk, check whether an existing page already covers similar ground and would be better served by consolidation and a content upgrade than a new, thinner page.

### How To Build an AI Trust Signal Strategy That Doubles as a Review Generation Strategy
**Source:** Search Engine Journal — https://www.searchenginejournal.com/ai-trust-signal-strategy-reviewly-spa/578121/
**Date:** 2026-06-16

Recommends building continuous review generation rather than one-off campaigns — a steady 5–10 new reviews a month reads better to AI systems than a large but stagnant total. Concrete steps: map customer touchpoints for review requests, prioritize Google Reviews, encourage detailed review text, and respond to every review, especially negative ones.

**Why it matters:** Set up a lightweight recurring review-request process for web-ly.co.uk/client work (e.g. an automated post-project text or email) rather than a single push — steady review velocity and response rate are concrete, checkable practices, not vague "get more reviews" advice.

### Google's Unexpected Take On Site Folder Structure And SEO
**Source:** Search Engine Journal — https://www.searchenginejournal.com/googles-unexpected-take-on-site-folder-structure-and-seo/579268/
**Date:** 2026-06-15

Mueller said URL folder structure choices (e.g., `/blog/` vs. `/en-us/blog/`) are unlikely to meaningfully affect SEO performance either way — the main benefit of locale-specific folders is easier analytics segmentation by country/language, not a ranking advantage. The main recommendation is to pick one consistent structure and stick with it.

**Why it matters:** Don't restructure web-ly.co.uk's URL paths for presumed SEO gain from folder naming alone — consistency matters more than the specific folder scheme chosen.

### Google's Agent-Friendly Checklist Is The Accessibility Audit Restated
**Source:** Search Engine Journal — https://www.searchenginejournal.com/googles-agent-friendly-checklist-is-the-accessibility-audit-restated/575495/
**Date:** 2026-06-12

Google's "agent-friendly" website rules for AI agents largely restate standard web-accessibility practice: use real semantic elements (`<button>`, `<a>`) instead of styled `<div>`s, show visible state changes on interaction, keep layouts stable, set `cursor: pointer` on clickable elements, properly associate form labels with inputs, and keep tap targets reasonably sized.

**Why it matters:** A standard accessibility pass on web-ly.co.uk (semantic markup, labelled forms, visible focus/hover states, stable layout) now double-serves both human usability and AI-agent/crawler readability — worth treating as one unified checklist rather than two.

### Google Ask Maps Updates – How They Impact Your Business Profile
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-ask-maps-updates-how-they-impact-your-business-profile/577542/
**Date:** 2026-06-08

Google's Ask Maps feature answers complex, multi-condition local queries (e.g. "24-hour locksmiths available now") by pulling from Business Profile completeness — accurate hours, recent reviews, complete attributes, and a working website link.

**Why it matters:** Keep web-ly.co.uk's and client Google Business Profiles fully filled in (hours, attributes, working website link) rather than minimally set up — incomplete profiles are less likely to surface in AI-generated conversational answers like Ask Maps.

### How Can You Implement Entity Optimization Without Relying On Schema Markup? – Ask An SEO
**Source:** Search Engine Journal — https://www.searchenginejournal.com/ask-an-seo-what-does-entity-optimization-mean/575597/
**Date:** 2026-06-04

Entity optimization goes beyond schema: keep how the brand/product/person is named consistent across code and copy, use unique identifiers where relevant, place related entities near each other contextually, maintain clear site taxonomy and internal linking, and build a dedicated "entity home" page for each core brand/product/person the site wants recognized.

**Why it matters:** Make sure web-ly.co.uk names itself, its founder(s), and its core services/products consistently everywhere (nav, footer, About page, schema) and give each a clear canonical "home" page — schema alone won't establish entity identity without that consistency.

### What Is A Migration Hangover Traffic Drop & How Do You Avoid It?
**Source:** Search Engine Journal — https://www.searchenginejournal.com/what-is-a-migration-hangover-traffic-drop-how-do-you-avoid-it/575102/
**Date:** 2026-06-05

Pre-migration: crawl the existing site to document every URL and its tags, map each old URL to a tested 301 redirect, and audit structured data. Post-launch: confirm robots.txt and noindex tags are correctly set on the live (not staging) site before it goes live, and submit a fresh XML sitemap immediately. SEO should be involved before migration, not brought in afterward to fix problems.

**Why it matters:** Directly applicable to Webly's client site redesign/relaunch work — before any site relaunch (including web-ly.co.uk's own), produce a full URL/redirect map and double-check robots.txt/noindex settings are flipped correctly for production, not left in a staging-safe "block everything" state.

### How To Use Lighthouse To Test Your Website For Agentic Readiness
**Source:** Search Engine Journal — https://www.searchenginejournal.com/how-to-use-lighthouse-to-test-your-website-for-agentic-readiness/577421/
**Date:** 2026-06-02

Walks through Chrome's new Lighthouse "Agentic Browsing" report, which checks three things: proper accessibility-tree structure so AI agents can navigate the page, optional WebMCP support for exposing structured tools to agents, and — separately, for agent-specific instructions rather than SEO — an optional `llms.txt` file.

**Why it matters:** Run Lighthouse's Agentic Browsing report against key web-ly.co.uk pages as a free, low-effort way to spot accessibility-tree gaps that hurt both AI-agent navigation and standard screen-reader accessibility at once.

### The technical SEO checklist for search engines and AI search
**Source:** SEMrush — https://www.semrush.com/blog/technical-seo-checklist/
**Date:** 2026-06-23

Core checklist: confirm indexing status in Search Console/Bing Webmaster Tools (check the Pages report for exclusion reasons); fix crawl obstacles like broken redirects, server errors, and unintended robots.txt blocks; and keep Core Web Vitals within target (LCP under 2.5s, INP under 200ms, CLS under 0.1) using PageSpeed Insights. The same technical fixes that help classic search also determine whether AI systems can access the content.

**Why it matters:** Use this as a recurring checklist for Sentinel's technical audits of web-ly.co.uk: indexing status, crawl errors, and the three Core Web Vitals thresholds above.

### 12 SEO writing tips to earn visibility [2026]
**Source:** SEMrush — https://www.semrush.com/blog/seo-writing/
**Date:** 2026-06-10

Recommends identifying the primary keyword and search intent before writing, structuring content with clear subheadings that naturally work in primary/secondary keywords, prioritizing original value (first-hand experience, expert quotes, original data) over generic rehashes, and adding both internal and external links to establish topical relationships.

**Why it matters:** Apply this as a pre-publish checklist for any new page/post on web-ly.co.uk: confirm target keyword and intent, use descriptive subheadings, include something original, and add relevant internal links to existing pages.

### What are URL parameters? A guide on how to use them
**Source:** SEMrush — https://www.semrush.com/blog/url-parameters/
**Date:** 2026-06-26

Recommends canonical tags on parameterized URLs to consolidate link equity onto the primary page, robots.txt rules to block parameter combinations that generate large numbers of near-duplicate pages, and internal links that always point to the clean canonical URL rather than a parameterized variant. Also advises against using URL parameters for localization — use dedicated URLs with hreflang instead.

**Why it matters:** Confirm web-ly.co.uk's internal links (nav, footer, CTAs) always point to clean canonical URLs rather than tracking/query-parameter variants, and add canonical tags anywhere parameters could otherwise create duplicate-content pages.

### Google E-E-A-T: What it is & how it affects SEO
**Source:** SEMrush — https://www.semrush.com/blog/eeat/
**Date:** 2026-06-23

Sets out concrete E-E-A-T practices: showcase first-hand experience (original photos, testing, personal results), display author credentials prominently, build authority through quality backlinks and digital PR, and demonstrate trustworthiness via HTTPS, a visible privacy policy, transparent contact details, and genuine customer reviews.

**Why it matters:** Audit web-ly.co.uk for the trust basics — HTTPS, a visible privacy/contact page, and real testimonials/reviews with attribution — and add short author/founder bios to key pages, since these are concrete, checkable E-E-A-T signals rather than abstract ones.

### Content gap analysis: A step-by-step guide
**Source:** SEMrush — https://www.semrush.com/blog/content-gap-analysis/
**Date:** 2026-06-23

Lays out seven ways to find content gaps: find keywords competitors rank for that you don't, identify topics where your brand is missing from AI citations/mentions, mine real audience questions from support/sales/reviews, find underperforming existing pages via analytics, compare your content's extractability against top-ranking pages, and check for genuinely original angles versus competitors.

**Why it matters:** Periodically run a lightweight version of this against web-ly.co.uk's service pages — check what competitor small-business sites rank for that Web-ly doesn't cover, and mine real client questions for new page/FAQ topics rather than guessing.

### How to optimize for the agentic web: a guide for marketers
**Source:** SEMrush — https://www.semrush.com/blog/how-to-optimize-for-the-agentic-web/
**Date:** 2026-06-16

Recommends fixing standard technical issues (misconfigured robots.txt, slow load times, JS-rendered content agents can't read, broken links, redirect loops, 5xx errors) and adapting content for AI-agent navigation: use specific, unambiguous button/link labels ("Book a demo" rather than "Learn more"), avoid pop-ups that block agent navigation, keep pricing and specs as readable text rather than embedded in images, and add schema markup for products, FAQs, and organization details.

**Why it matters:** Check web-ly.co.uk's CTAs use specific labels rather than vague ones, that pricing/service details are real text (not images), and that no pop-up blocks the main content path — this helps AI-agent browsing and human usability at once.

### 9 ways to improve SEO rankings and traffic
**Source:** SEMrush — https://www.semrush.com/blog/improve-seo/
**Date:** 2026-06-04

Recommends optimizing title tags (under ~60 characters) and meta descriptions (under ~135 characters) with target keywords, a proper H1/H2 hierarchy with related keywords, and descriptive alt text on every image. On the technical side: check indexing status in Search Console, fix crawl errors and redirect chains, and keep page speed fast; also recommends consolidating pages that target similar keywords to prevent cannibalization.

**Why it matters:** Nothing new versus other checklists in this document, but the explicit link to keyword cannibalization is a useful reminder to check web-ly.co.uk's keyword map (see entries above) before adding a page that might compete with an existing one.

### Keyword strategy in SEO: What it is & how to create one
**Source:** SEMrush — https://www.semrush.com/blog/keyword-strategy/
**Date:** 2026-06-04

Recommends establishing a baseline from current Search Console/AI-platform visibility, finding gaps via competitor and prompt analysis, then organizing opportunities into topic clusters built around a pillar page with supporting subpages — each evaluated for search intent, difficulty, and the resources needed to compete. Recommends tracking results with position tracking and adjusting the strategy as rankings shift.

**Why it matters:** The pillar-page-plus-supporting-subpages structure is a concrete pattern to apply when web-ly.co.uk's keyword map (already recommended above) reveals a cluster of related terms — build one authoritative page and link supporting content into it, rather than one page per keyword.

### How to get your website indexed by Google
**Source:** SEMrush — https://www.semrush.com/blog/google-index/
**Date:** 2026-06-02

Recommends submitting an XML sitemap via Search Console, using the URL Inspection tool to request indexing of specific pages, and strengthening internal linking so crawlers can discover new pages. Flags common indexing blockers to check first: robots.txt errors, stray noindex tags, duplicate content, and 404s.

**Why it matters:** When web-ly.co.uk publishes a new page, submit/refresh the sitemap and request indexing via URL Inspection rather than waiting for organic discovery, and rule out robots.txt/noindex/duplicate-content issues first if a page isn't getting indexed.

---

## May 2026

### Google SERP Layout Shift: Position 1 Now Appears Halfway Down The Page
**Source:** Search Engine Journal — https://www.searchenginejournal.com/updated-serps-new-study-measures-the-serp-in-pixels-not-ranks-recap/577359/
**Date:** 2026-05-29

New data shows organic position #1 now sits roughly 635 pixels down the desktop page (and is invisible on mobile roughly 60% of the time) as AI Overviews and ads push it below the fold, while rich-snippet elements like images, prices, and ratings can nearly double a result's visual footprint.

**Why it matters:** When prioritizing SEO work on web-ly.co.uk, weight schema/rich-snippet work by likely pixel/visual gain on target keywords, not just search volume — a plain blue link at position 1 may now be less visible than a smaller listing with rich results.

### Core Web Vitals: WordPress And Astro Versus Everyone Else
**Source:** Search Engine Journal — https://www.searchenginejournal.com/core-web-vitals-wordpress-and-astro/575818/
**Date:** 2026-05-27

Analysis of Core Web Vitals performance across platforms found that managing page complexity matters as much as raw page weight — efficient rendering, stable layouts, and responsive interactivity (how images, JS execution, and dynamic content are handled) drive LCP/INP/CLS as much as file-size reduction does.

**Why it matters:** When optimizing web-ly.co.uk's Core Web Vitals, don't stop at compressing images/assets — also check for layout stability (reserved space for dynamic elements) and JS execution cost, since those affect CLS/INP independently of page weight.

### Machine-First Architecture: How To Build Websites Machines Can Identify, Read, Cite & Use
**Source:** Search Engine Journal — https://www.searchenginejournal.com/machine-first-architecture-how-to-build-websites-machines-can-identify-read-cite-use/574431/
**Date:** 2026-05-26

Proposes a four-pillar site architecture: establish a clear, resolvable organizational identity; structure the underlying data model before page design; compose content as modular units with explicit authorship and dating; and build interaction pathways usable by automated agents — implemented in that sequential order.

**Why it matters:** When restructuring web-ly.co.uk's information architecture, nail down consistent business/entity identity and a clear content data model first, before focusing on visual page design — getting the foundation right makes every page built on top of it easier to keep consistent.

### All You Need To Know About Cloudflare's Agent Readiness Score
**Source:** Search Engine Journal — https://www.searchenginejournal.com/all-you-need-to-know-about-cloudflares-agent-readiness-score/574226/
**Date:** 2026-05-24

Reviews Cloudflare's "Agent Readiness Score" scanner (isitagentready.com), which checks 16 signals across discoverability, content negotiation, bot access, API/auth discovery, and commerce protocols — but warns against optimizing for the composite score itself, since gaming it (e.g. adding empty protocol declarations) doesn't reflect real readiness.

**Why it matters:** If checking web-ly.co.uk's AI-agent readiness, use a tool like this to review individual checks (robots.txt, sitemap, Markdown content negotiation) rather than chasing the headline score — the real-world signals it flags are worth fixing regardless of the score itself.

### How To Stress-Test A Staging Environment To Surface Risks Pre-Launch – Ask An SEO
**Source:** Search Engine Journal — https://www.searchenginejournal.com/ask-an-seo-how-do-you-stress-test-a-staging-environment/573559/
**Date:** 2026-05-21

Before launching a redesign or migration, crawl the staging site with multiple user-agents (desktop, mobile, and search-engine bots) to catch rendering differences, keep staging as close to production configuration as possible so tests are meaningful, benchmark current production performance for comparison, and check known edge cases before going live.

**Why it matters:** For any Webly client redesign (or a web-ly.co.uk relaunch), crawl the staging build with a search-bot user agent before launch and compare against a benchmark of the current live site's key metrics/pages.

### Mueller Explains Why Google Uses Markdown On Dev Docs
**Source:** Search Engine Journal — https://www.searchenginejournal.com/mueller-explains-why-google-uses-markdown-on-dev-docs/575465/
**Date:** 2026-05-20

John Mueller said Google publishes markdown versions of its developer docs to help AI coding tools parse reference material more efficiently, calling it "a temporary crutch," but explicitly said this practice doesn't make sense for non-developer sites even as agentic traffic grows.

**Why it matters:** Don't add a markdown-mirror of every web-ly.co.uk page chasing AI-agent readiness — per Google's own team, that's a narrow fix for developer-documentation sites, not a general SEO practice worth the maintenance overhead.

### Google's llms.txt Guidance Depends On Which Product You Ask
**Source:** Search Engine Journal — https://www.searchenginejournal.com/googles-llms-txt-guidance-depends-on-which-product-you-ask/575431/
**Date:** 2026-05-20

Google's Search team says `llms.txt` isn't needed for Search visibility — its AI-optimization guide says it "should be skipped" — even though Chrome's Lighthouse tool separately checks for its presence as part of browser-agent readiness. Two different Google teams give two different answers.

**Why it matters:** Don't build an `llms.txt` file for web-ly.co.uk expecting an SEO or AI Overview ranking benefit — it has no bearing on Google Search visibility; only add one if supporting third-party AI agents/browsers is a goal in its own right.

### SERP FAQ Removal & New Data Challenge Schema's AI Search Value
**Source:** Search Engine Journal — https://www.searchenginejournal.com/serp-faq-removal-new-data-challenge-schemas-ai-search-value/574993/
**Date:** 2026-05-16

Google discontinued FAQ rich results in the SERP, and separate Ahrefs research found adding FAQ/JSON-LD schema produced no measurable increase in AI Overview, AI Mode, or ChatGPT citations. The practical case for FAQ schema specifically as an AI-visibility tactic has weakened; direct, clearly structured prose answers in the visible HTML matter more than hidden markup.

**Why it matters:** Don't rely on FAQ schema alone to earn AI citations or rich results — keep FAQ schema for genuine FAQ content if desired, but put the real effort into clear, direct, visible answer text in the page itself.

### Data Shows AI Overviews Exposing Negative Reviews Without User Intent. What To Do Next
**Source:** Search Engine Journal — https://www.searchenginejournal.com/data-shows-ai-overviews-exposing-negative-reviews-spa/574755/
**Date:** 2026-05-13

AI Overviews can surface negative reviews or complaints about a brand even without the searcher asking a comparison question. Recommends a four-step response: query AI tools directly with comparative questions to see what negative claims surface, search complaint platforms and Reddit to map the footprint, correct or remove inaccurate content where possible, and build up positive, citable content that AI systems prefer.

**Why it matters:** Periodically prompt ChatGPT/Perplexity/AI Overviews with comparison-style questions about Web-ly and its services to see what negative material AI is surfacing, then address inaccurate claims directly and keep positive, factual content well-maintained to crowd it out.

### How To Build Local Pages That Win In AI-Powered Search
**Source:** Search Engine Journal — https://www.searchenginejournal.com/how-to-build-local-pages-that-win-in-ai-powered-search/574668/
**Date:** 2026-05-12

Recommends strengthening location-page foundations so they're authoritative and genuinely localized rather than templated: understand how AI discovers a given location through the page itself, business listings, schema, and reviews, and prioritize whichever technical and content signals matter most for that location's visibility.

**Why it matters:** If web-ly.co.uk or client sites add location/service-area pages, make each one genuinely distinct (real local detail, not a copy-pasted template) and keep the page, LocalBusiness schema, and listings/reviews consistent with each other.

### How To Run a Technical SEO Audit for AI Search Visibility
**Source:** Search Engine Journal — https://www.searchenginejournal.com/technical-ai-seo-audit-jetoctopus-spa/572262/
**Date:** 2026-05-12

Five-step audit: check server logs for AI bot user agents (OAI-SearchBot, PerplexityBot, etc.); confirm deep pages load quickly and aren't hidden behind client-side JavaScript, since AI bots generally don't render JS; review robots.txt to ensure AI crawlers aren't accidentally blocked; look in Search Console for high-impression/zero-click "phantom impressions" that indicate AI bot activity; and monitor bot activity monthly.

**Why it matters:** Since AI crawlers largely don't execute JavaScript and rarely go more than a few clicks deep, make sure web-ly.co.uk's key content is present in server-rendered HTML (not JS-only) and reachable within a few links of the homepage, and audit robots.txt isn't blocking AI crawlers unintentionally.

### Schema Markup Didn't Move AI Citations In Ahrefs Test
**Source:** Search Engine Journal — https://www.searchenginejournal.com/schema-markup-didnt-move-ai-citations-in-ahrefs-test/574568/
**Date:** 2026-05-11

Ahrefs testing found adding schema markup to pages already cited by AI systems did not increase citation rates in Google AI Overviews, AI Mode, or ChatGPT. Pages cited by AI are about three times more likely to already have schema, but that correlation appears to reflect overall site quality rather than schema causing the citation.

**Why it matters:** Treat schema markup as a hygiene/rich-results tool, not a lever for AI-citation growth — don't over-invest engineering time expecting schema alone to drive AI visibility gains; content quality and clarity matter more.

### Google Drops FAQ Rich Results From Search
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-drops-faq-rich-results-from-search/574429/
**Date:** 2026-05-10

Google permanently discontinued FAQ rich results in Search, completing a deprecation begun in 2023. FAQ schema markup carries no penalty for remaining on a page but will no longer generate a visible rich result, and Google is removing FAQ reporting from Search Console (June 2026) and API support (August 2026).

**Why it matters:** Don't invest further effort adding FAQ schema to web-ly.co.uk expecting a rich-result snippet — it's safe to leave existing FAQ schema in place, but there's no upside left in adding more of it purely for SERP appearance.

### How To Design URL Structures For AI Retrieval, Not Just Rankings
**Source:** Search Engine Journal — https://www.searchenginejournal.com/how-to-design-url-structures-for-ai-retrieval-not-just-rankings/571939/
**Date:** 2026-05-06

Recommends keeping URL structures shallow (roughly three levels deep), human-readable, and descriptive of the actual content or intent — since AI retrieval systems use the URL slug itself as a semantic signal when deciding whether to cite a page, differently from how search engines primarily use it for ranking.

**Why it matters:** When creating new pages on web-ly.co.uk, keep the URL path shallow and use a descriptive slug that states the topic plainly (e.g. `/services/qr-codes/` not `/blog/p/1234/`) — this helps both classic crawling and AI citation.

### Google Is Testing New Bot Authorization Standard
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-is-testing-new-bot-authorization-standard/573957/
**Date:** 2026-05-05

Google is piloting "Web Bot Auth," an experimental cryptographic protocol (HTTP Message Signatures via JSON Web Key Set) that lets sites verify automated traffic through signed credentials rather than relying solely on user-agent strings or IP ranges. It remains experimental — Google isn't signing every request yet.

**Why it matters:** No immediate action needed for web-ly.co.uk; it's worth asking the hosting provider whether/when Web Bot Auth support is planned, but continue relying on existing bot-verification methods (IP/reverse-DNS/user-agent checks) for now.

### SEO basics: How to do SEO for beginners
**Source:** SEMrush — https://www.semrush.com/blog/seo-basics/
**Date:** 2026-05-20

A foundational checklist: title tags (50–60 characters) and meta descriptions (under ~105 characters) with target keywords, a logical H1–H6 heading hierarchy, descriptive hyphenated URLs, image alt text, and internal links with descriptive anchor text. Technical basics: submit an XML sitemap via Search Console, enforce HTTPS, and monitor Core Web Vitals for page load performance.

**Why it matters:** A concise baseline checklist worth running against any new web-ly.co.uk page before publishing — nothing here is new versus other entries in this document, but it's a fast single-pass sanity check.

### Google publishes guide to optimizing for generative AI search
**Source:** SEMrush — https://www.semrush.com/blog/google-publishes-generative-ai-search-guide/
**Date:** 2026-05-15

Covers Google's own official guidance that standard SEO remains the foundation for AI visibility: keep content high-quality and technically sound enough to rank in regular search, avoid artificially fragmenting multi-topic pages, and skip special AI-only formatting like `llms.txt` files or separate schema-only versions of a page.

**Why it matters:** Reinforces other entries in this document — don't build separate AI-optimized versions of web-ly.co.uk pages; the same technically sound, well-structured page that ranks normally is what Google says its AI features rely on too.

### How to find buyer intent keywords for organic & AI search
**Source:** SEMrush — https://www.semrush.com/blog/buyer-keywords/
**Date:** 2026-05-15

Recommends four ways to surface buyer-intent keywords: look for purchase-modifier terms ("buy," "best," "discount") in Keyword Planner, mine autocomplete/"People Also Ask"/"People Also Search For" for commercial queries, validate volume and intent with a keyword database tool, and check how people phrase commercial questions to AI systems (e.g. "what's the best [product]").

**Why it matters:** When planning new web-ly.co.uk service pages, prioritize terms with purchase intent over generic informational keywords — a page ranking for "buy QR code signage UK" is worth more to a small business than one ranking for a broad, informational term with more volume but less intent.

### How to do keyword research in 2026 (6 ways + framework)
**Source:** SEMrush — https://www.semrush.com/blog/keyword-research/
**Date:** 2026-05-05

Lists six ways to find keywords beyond standard tools: check existing visibility in Search Console/Bing Webmaster Tools, mine first-party data from sales calls and support tickets, scan social platforms (Reddit, YouTube comments) for real phrasing, run competitor gap analyses, and review SERP features like "People Also Ask." Recommends prioritizing by conversion potential and "click potential" — how likely a keyword is to drive an actual visit rather than being fully answered by an AI Overview.

**Why it matters:** Mining real customer language from sales calls/support messages is a free, high-signal keyword source for a small business like web-ly.co.uk that competitor tools won't surface — worth doing before reaching for paid keyword databases.

---

## April 2026

### The Technical SEO Audit Needs A New Layer
**Source:** Search Engine Journal — https://www.searchenginejournal.com/technical-seo-audit-new-layer/571583/
**Date:** 2026-04-27

Proposes extending the standard technical SEO audit with five additional checks for the AI-crawler era: robots.txt rules covering individual AI bots (GPTBot, ClaudeBot, PerplexityBot), confirming critical content isn't hidden behind client-side JavaScript, complete structured data, semantic HTML that produces a clean accessibility tree, and monitoring of AI discoverability/extractability signals.

**Why it matters:** Add these five checks to Sentinel's technical audit routine for web-ly.co.uk — most are extensions of existing good practice (structured data, semantic HTML, no JS-only content) rather than net-new work, but explicitly checking AI-bot-specific robots.txt rules is a genuinely new item.

### Google May Expand Unsupported Robots.txt Rules List
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-may-expand-unsupported-robots-txt-rules-list/572866/
**Date:** 2026-04-23

Google plans to expand its documentation of unsupported robots.txt directives, using real-world HTTP Archive data to identify the 10–15 most common non-standard rules people write beyond the four Google actually supports (user-agent, allow, disallow, sitemap), and may broaden how it handles common misspellings of "disallow."

**Why it matters:** Double-check web-ly.co.uk's robots.txt only relies on the four directives Google actually supports — any custom/unsupported directive someone copied from a template is silently ignored, not enforced.

### Google Lists Best Practices For Read More Deep Links
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-lists-best-practices-for-read-more-deep-links/572423/
**Date:** 2026-04-20

Google documented best practices for "Read more" deep-link snippets that jump users to a specific page section: keep the target content visible on initial page load (avoid hiding it in expandable/tabbed sections), don't use JavaScript to control scroll position, and preserve hash fragments in the URL when using the History API.

**Why it matters:** If web-ly.co.uk uses expandable/accordion sections or tabs for long-form content, make sure the underlying content is present and visible in the initial page load (not JS-gated) so Google can both index it and deep-link to it accurately.

### Google Answers If Outbound Links Pass "Poor Signals"
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-answers-if-outbound-links-pass-poor-signals/571687/
**Date:** 2026-04-10

John Mueller clarified that Google generally ignores links from low-quality or policy-violating sites rather than treating them as carrying negative "link cooties" that could harm the linking-to site's own rankings.

**Why it matters:** Don't panic over an occasional low-quality inbound link, and don't worry that linking out to a mediocre resource from web-ly.co.uk will drag down its own rankings — Google's stated position is that it simply disregards such links rather than propagating harm either direction.

### Breaking Content & SEO Silos To Build Entity Authority in AI Search
**Source:** Search Engine Journal — https://www.searchenginejournal.com/entity-authority-ai-search-victorious-spa/570686/
**Date:** 2026-04-09

Recommends a four-phase workflow where SEO and content work jointly around 3–5 core entities rather than scattered individual topics, and — going beyond generic "be consistent" entity advice — specifically calls for distributing internal-linking effort across the whole cluster of topically related pages, prioritizing fixes on pages that are relevant but currently under-linked from the rest of the cluster.

**Why it matters:** When doing an internal-link audit of web-ly.co.uk, group pages by the core entity/topic they support (e.g. all QR-code-related pages) and check that under-linked pages in that group get connected from their relevant siblings, not just from the homepage.

### ChatGPT Now Crawls 3.6x More Than Googlebot: What 24M Requests Reveal
**Source:** Search Engine Journal — https://www.searchenginejournal.com/chatgpt-googlebot-crawl-data-alliai-spa/570885/
**Date:** 2026-04-07

Data from 24 million requests found ChatGPT-User now generates 3.6x more crawl requests than Googlebot, and most robots.txt files — written for a "Googlebot-first" world — have no explicit directives for AI crawlers like ChatGPT-User, ClaudeBot, or PerplexityBot.

**Why it matters:** Review web-ly.co.uk's robots.txt to explicitly state (allow or block) each major AI crawler by name rather than leaving them to fall through on default behavior, and clean up any stale URLs throwing errors, since AI bots now generate more crawl volume than Google's own crawler.

### 11 SEO blog tips to rank in Google and get cited by AI
**Source:** SEMrush — https://www.semrush.com/blog/blog-seo/
**Date:** 2026-04-29

Recommends working target keywords naturally into title tags, meta descriptions, the H1, and body copy, structuring posts with clear H2/H3 subheadings that lead with a direct answer to the reader's likely question, and keeping paragraphs concise and scannable. Also recommends descriptive alt text, schema markup, and a technical check (indexing status, page speed) once the content itself is solid.

**Why it matters:** For any web-ly.co.uk blog/article content, lead each subsection with the direct answer before the supporting explanation — this is the same "answer-first" structure recommended elsewhere in this document for both human scanning and AI extraction.

### What is technical SEO? Basics and best practices
**Source:** SEMrush — https://www.semrush.com/blog/technical-seo/
**Date:** 2026-04-23

Sets out the technical foundation: a clear site structure with every page reachable within a few clicks of the homepage, an XML sitemap submitted to Search Console, and HTTPS throughout. Beyond that baseline, recommends fixing duplicate content, optimizing page speed and mobile responsiveness, adding structured data, fixing broken pages with proper redirects, and monitoring Core Web Vitals — framed as ongoing maintenance, not a one-off task.

**Why it matters:** Use the "few clicks from the homepage" rule as a concrete test for web-ly.co.uk's structure — if a service or location page needs more than 2-3 clicks from the homepage to reach, that's a real, fixable technical issue rather than an abstract best practice.

### 10 link building strategies that still work in 2026
**Source:** SEMrush — https://www.semrush.com/blog/link-building-strategies/
**Date:** 2026-04-22

Lays out ten link-building tactics ranked roughly by effort: analyzing competitor backlink profiles for prospects, fixing broken links on other sites with your own content, converting unlinked brand mentions into real links, and creating genuinely citable assets (calculators, original research). Higher-effort tactics include pitching content to publications, guest posting, HARO-style journalist requests, digital PR, reclaiming lost backlinks, and partner/community links.

**Why it matters:** Reinforces the low-effort-first approach already logged for web-ly.co.uk's link building — unlinked-mention conversion and broken-link fixes cost little and are worth running as a recurring quarterly check before investing in guest posting or digital PR.

### How to do a website audit in 2026 (+ free tracker)
**Source:** SEMrush — https://www.semrush.com/blog/website-audit/
**Date:** 2026-04-15

Lays out nine audit steps: check crawlability/indexability via Search Console, verify AI-bot access and page structure, check Core Web Vitals, review on-page elements (title tags, meta descriptions), assess content quality via engagement metrics, analyze the backlink profile, test mobile/accessibility, and validate schema markup. Recommends prioritizing fixes by severity (errors, warnings, notices) rather than tackling everything at once.

**Why it matters:** Use this as Sentinel's standing audit checklist for web-ly.co.uk — the severity-based prioritization (fix errors before notices) is a practical way to sequence audit findings rather than treating every flagged issue as equally urgent.

### Local Keyword Research for SEO: What It Is & How to Do It
**Source:** SEMrush — https://www.semrush.com/blog/local-keyword-research/
**Date:** 2026-04-14

Recommends listing services and target locations, then researching high-intent, manageable-difficulty local terms and mapping each to a dedicated location page. Also recommends working local keywords into the Google Business Profile description, tracking rankings by device and location, and mining competitor keywords plus neighborhood-level terms for lower-competition, higher-conversion opportunities.

**Why it matters:** For web-ly.co.uk or any client with multiple service areas, map local keywords to dedicated location pages rather than one generic page — neighborhood-level terms specifically are called out as a low-competition opportunity small local sites can realistically win.

---

## March 2026

### Google Explains Googlebot Byte Limits And Crawling Architecture
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-explains-googlebot-byte-limits-and-crawling-architecture/570961/
**Date:** 2026-03-31

Gary Illyes explained Googlebot shares crawling infrastructure with other Google products, and confirmed pages get truncated once they exceed 2MB (HTTP headers count toward that limit), with external resources like CSS/JS getting separate byte allowances.

**Why it matters:** Keep critical content, meta tags, and structured data high up in a page's HTML on web-ly.co.uk, and avoid inline base64-encoded images or bloated navigation markup — content pushed past the 2MB mark on a page simply won't be seen by Google at all.

### Google: Pages Are Getting Larger & It Still Matters
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-pages-are-getting-larger-it-still-matters/570875/
**Date:** 2026-03-30

Google's Search Relations team noted the median mobile homepage has nearly tripled in size over the past decade (845KB in 2015 to 2,362KB in 2025); while Google's crawl limit sits at a generous 15MB per URL, page weight still meaningfully affects real users, especially on slower connections.

**Why it matters:** Don't treat Google's high crawl-size ceiling as license to ignore page weight on web-ly.co.uk — keep optimizing images/assets for actual visitor load times, since that's the practical constraint, not Google's crawler limit.

### The Death Of The Static GBP: Why Dynamic Profiles Are The New Local Ranking Factor
**Source:** Search Engine Journal — https://www.searchenginejournal.com/why-dynamic-profiles-are-the-new-local-ranking-factor/568200/
**Date:** 2026-03-29

Argues a "set and forget" Google Business Profile no longer performs — active engagement (regular posts, fresh photos, prompt review requests, accurate hours) now functions as a freshness signal for both classic map-pack rankings and AI-driven local discovery.

**Why it matters:** Put a recurring cadence on web-ly.co.uk's/client GBP management — e.g. a weekly post, new photos at least twice a month, and review requests within 24 hours of finishing a job — rather than treating the profile as a one-time setup task.

### Google Adds AI & Bot Labels To Forum, Q&A Structured Data
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-adds-ai-bot-labels-to-forum-qa-structured-data/570425/
**Date:** 2026-03-24

Google updated Discussion Forum and Q&A structured data with a new `digitalSourceType` property to label AI-generated content (`TrainedAlgorithmicMediaDigitalSource` for full AI generation, `AlgorithmicMediaDigitalSource` for simpler automation), plus a `commentCount` property and expanded `sharedContent` subtypes.

**Why it matters:** If web-ly.co.uk or a client site runs a forum, comments section, or Q&A page and uses AI assistance to draft any of that content, add the appropriate `digitalSourceType` value to stay compliant with Google's disclosure expectations for that schema type.

### Google Removes JavaScript SEO Warning, Says It's Outdated
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-removes-javascript-seo-warning-says-its-outdated/568829/
**Date:** 2026-03-04

Google removed long-standing guidance advising site owners to test pages with JavaScript disabled or in a text-only browser, saying the advice is now outdated since Google reliably renders JavaScript and modern assistive technology handles it well.

**Why it matters:** This isn't license to ignore JS-dependent content entirely — Google's renderer is more capable than it used to be, but per other entries in this document (the 5-second rendering window test, ChatGPT's inability to run JS), critical content should still not depend solely on JavaScript execution, particularly for non-Google AI crawlers.

### The Data Reveals: What's Driving Local Rankings Now
**Source:** Search Engine Journal — https://www.searchenginejournal.com/what-the-data-shows-about-local-rankings/565920/
**Date:** 2026-03-04

Analysis of Local Pack/Maps ranking factors in 2026 found reputation management — review volume, velocity, ratings, and how promptly owners respond — has become a core ranking driver, with a static high rating no longer enough on its own.

**Why it matters:** For client and web-ly.co.uk local visibility, prioritize a consistent, ongoing flow of new reviews and prompt owner responses over chasing a marginally higher average rating — velocity and responsiveness are the signals actually moving rankings.

### Google Clarifies How It Picks Thumbnails For Search, Discover
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-clarifies-how-it-picks-thumbnails-for-search-discover/568628/
**Date:** 2026-03-02

Google confirmed publishers can influence which image is chosen as a search/Discover thumbnail via the `og:image` meta tag or schema.org properties (`primaryImageOfPage`, or `image` within main entity markup), and recommends choosing relevant, representative images while avoiding generic logos, text-heavy images, and poor aspect ratios.

**Why it matters:** Set an explicit `og:image` (or matching schema image property) on web-ly.co.uk's key pages rather than leaving thumbnail selection to chance — and avoid using the site logo or text-heavy graphics as the designated image.

### What AI Sees When It Visits Your Website (And How To Fix It)
**Source:** Search Engine Journal — https://www.searchenginejournal.com/how-ai-crawls-sites-scrunchai-spa/568166/
**Date:** 2026-03-02

AI bots interpret site content differently from humans and from Googlebot; the piece recommends explicitly allowing AI crawlers in robots.txt, serving content via server-rendered HTML rather than heavy client-side JavaScript, and checking server logs to confirm which AI bots are actually crawling the site.

**Why it matters:** Periodically check web-ly.co.uk's server logs for AI-bot user agents (GPTBot, ClaudeBot, PerplexityBot, etc.) to verify they can actually reach and read key pages — this is the same discipline recommended elsewhere in this document for AI-search visibility audits.

### 12 SEO Techniques to Boost Your Visibility and Traffic [2026]
**Source:** SEMrush — https://www.semrush.com/blog/seo-techniques/
**Date:** 2026-03-25

Recommends fixing technical errors, warnings, and duplicate-content issues surfaced by a site audit as the foundation, then structuring content with descriptive headings and self-sufficient paragraphs so both users and AI systems can extract meaning without reading the whole page. Also recommends building internal links from a site's highest-authority pages using descriptive anchor text, and refreshing outdated content to signal freshness.

**Why it matters:** Use this as a priority order for web-ly.co.uk work — clear a site audit's error list first, then make each paragraph stand on its own (a real answer, not a lead-in), before spending time on freshness refreshes or new internal links.

### What Is On-Page SEO? And How to Do It
**Source:** SEMrush — https://www.semrush.com/blog/on-page-seo/
**Date:** 2026-03-20

An 11-item on-page checklist: place keywords naturally in headings and URLs, write accurate title tags (50–60 characters) and meta descriptions, structure content with a proper H1/H2/H3 hierarchy, write unique content that directly answers the query, add internal/external links with descriptive anchor text, use descriptive image filenames and alt text, compress images for speed, and add schema markup.

**Why it matters:** A useful standalone checklist to run web-ly.co.uk's key pages through periodically — most items overlap with other entries in this document, but having them as one 11-point list makes it easy to spot-check a page in a single pass.

### Google Knowledge Panel: What It Is & How to Get One
**Source:** SEMrush — https://www.semrush.com/blog/google-knowledge-panel/
**Date:** 2026-03-17

Recommends optimizing the site's About page with clear key facts and links to official social profiles, adding Organization schema markup, and creating/maintaining a Wikidata entry (which has less strict requirements than Wikipedia). Also recommends building a consistent web presence — press mentions, directory listings, verified social profiles, quality backlinks, and a Google Business Profile — then claiming the panel via Google's verification process once one appears.

**Why it matters:** A Wikidata entry plus Organization schema on web-ly.co.uk's About page is a concrete, doable step toward a Knowledge Panel and reinforces the `sameAs` entity-identity work already recommended elsewhere in this document — worth doing together rather than as separate tasks.

### What Is Landing Page Optimization? And How to Do It
**Source:** SEMrush — https://www.semrush.com/blog/landing-page-optimization/
**Date:** 2026-03-11

Recommends identifying the single main action a landing page should drive, prioritizing a clear headline and CTA above the fold, and keeping on-page messaging consistent with whatever ad, link, or search result brought the visitor there. Also recommends testing button design and trust indicators via A/B tests, checking mobile performance specifically, and tracking which traffic sources actually convert using UTM parameters.

**Why it matters:** Apply this to web-ly.co.uk's core service/landing pages — check each one has one clear action above the fold that matches the promise made in whatever link (search result, ad, social post) drove the click, rather than a generic homepage-style layout.

---

## February 2026

### Google Explains Why Its Crawler Ignores Your Resource Hints
**Source:** Search Engine Journal — https://www.searchenginejournal.com/google-explains-why-its-crawler-ignores-your-resource-hints/568321/
**Date:** 2026-02-26

Google clarified that resource hints like `preconnect`/`prefetch` don't influence Googlebot's crawling behavior, since Google's infrastructure doesn't face the latency issues browsers do; it also reiterated that SEO-relevant meta tags must stay in the HTML `<head>` for security reasons, and that raw HTML validity is not itself a ranking factor.

**Why it matters:** Don't bother adding resource hints to web-ly.co.uk purely to influence Googlebot — they're a real-user performance tool, not a crawling lever — and double-check that no meta/canonical/robots tags have accidentally ended up outside the `<head>`, since Google will disregard them there.

### 5 Ways Emerging Businesses Can Show Up In ChatGPT, Gemini & Perplexity
**Source:** Search Engine Journal — https://www.searchenginejournal.com/new-business-chatgpt-visibility-nofluff-spa/567226/
**Date:** 2026-02-18

Recommends five concrete steps for newer/smaller businesses to gain AI-search visibility: map out the brand's core "entity" in clear semantic language, run benchmark prompts periodically to track how AI describes the brand, implement machine-readable technical signals (JSON-LD schema, fast page speed), publish content structured to directly answer likely questions, and earn third-party mentions as an external trust signal.

**Why it matters:** For a small business site like web-ly.co.uk, external validation (being mentioned on other credible sites/directories) matters more to AI visibility than site age — pair basic schema/speed hygiene with active efforts to get named on other people's pages.

### Cloudflare's New Markdown for AI Bots: What You Need To Know
**Source:** Search Engine Journal — https://www.searchenginejournal.com/cloudflares-new-markdown-for-ai-bots-what-you-need-to-know/567339/
**Date:** 2026-02-13

Cloudflare launched a feature that automatically converts HTML pages to markdown at the network edge when an AI crawler requests it via content-negotiation headers, substantially cutting the token count AI systems need to process a page (in one example, from roughly 16,000 tokens to 3,000).

**Why it matters:** If web-ly.co.uk or a client site sits behind Cloudflare, check the Content-Signal header defaults (`ai-train`, `search`, `ai-input`) before opting into markdown conversion — decide deliberately whether AI systems should get the lighter, cheaper-to-process version of the site.

### Hidden HTTP Page Can Cause Site Name Problems In Google
**Source:** Search Engine Journal — https://www.searchenginejournal.com/hidden-http-page-can-cause-site-name-problems-in-google/567011/
**Date:** 2026-02-11

John Mueller explained that a leftover, non-redirected HTTP version of a homepage can cause Google to display the wrong site name/favicon in search results, because Googlebot may index that stale HTTP page differently than what real users see over HTTPS. Recommends checking the HTTP version directly with `curl` or Search Console's URL Inspection tool.

**Why it matters:** Confirm web-ly.co.uk's HTTP homepage redirects to HTTPS at the server level (not just via a meta refresh or client-side redirect) — an un-redirected HTTP leftover can silently corrupt how the site's name/icon appears in Google results.

### What Is a Title Tag? How to Optimize Your SEO Titles
**Source:** SEMrush — https://www.semrush.com/blog/title-tag/
**Date:** 2026-02-24

Recommends keeping title tags concise but descriptive (roughly 50–60 characters to avoid truncation), including the primary keyword exactly once, and matching the title tag closely to the page's H1 and to what top-ranking pages for that query actually promise. Also suggests glancing at competitor titles for structural inspiration rather than copying them outright.

**Why it matters:** Audit web-ly.co.uk's title tags against this checklist — keyword once, under ~60 characters, matching the H1 — since title tags remain one of the highest-leverage, lowest-effort on-page fixes available.

### How to Optimize Your Content for LLMs With Semrush
**Source:** SEMrush — https://www.semrush.com/blog/optimize-content-for-llms-with-semrush/
**Date:** 2026-02-23

Recommends structuring content so the direct answer to a likely question appears early in each section (question-and-answer framing rather than purely topical headings), breaking dense paragraphs into short, scannable sections and lists, adding visible author credentials, and backing claims with linked sources — the same signals LLMs weigh when deciding what to cite.

**Why it matters:** When restructuring web-ly.co.uk service/FAQ pages, lead each section with a direct one- or two-sentence answer before the supporting detail — this is a concrete, low-cost change that helps both skimming visitors and AI systems extract a citable answer.

### 7 Google Business Profile Optimization Tips to Drive Visibility
**Source:** SEMrush — https://www.semrush.com/blog/google-business-profile-optimization/
**Date:** 2026-02-19

Recommends selecting the most accurate primary and secondary GBP categories, writing a keyword-rich business description (up to 750 characters), regularly uploading fresh photos/videos, listing specific products and services, and posting updates consistently — alongside accumulating genuine reviews and keeping business information identical across platforms.

**Why it matters:** Turn this into a recurring checklist for web-ly.co.uk's and client Google Business Profiles — category accuracy and description quality are one-time fixes, but photo/post cadence needs an ongoing owner to keep the profile "active" per the freshness signals covered elsewhere in this document.

### 301 Redirects: How to Use Them & How They Affect SEO
**Source:** SEMrush — https://www.semrush.com/blog/301-redirects/
**Date:** 2026-02-18

Recommends updating internal links to point directly at a redirect's final destination rather than through it, removing redirected URLs from the XML sitemap in favor of their replacements, and avoiding redirect chains/loops by always pointing 301s straight at the ultimate target URL. Suggests a site-audit tool to catch chains and loops systematically.

**Why it matters:** After any page rename or content merge on web-ly.co.uk, update the internal links and sitemap to point at the new URL directly rather than leaving them to rely on the redirect — this shortens load times and keeps crawl budget from being spent walking redirect chains.
