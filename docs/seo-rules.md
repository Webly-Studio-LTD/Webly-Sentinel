# SEO Rules

Auto-maintained living reference of current SEO best practice, sourced daily from the SEMrush blog and Search Engine Journal. Each entry cites its source and date. This document is read by Sentinal's Site-Check routine to decide what changes to make to web-ly.co.uk — treat entries here as the current source of truth for on-page/technical SEO practice.

---

## August 2026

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

### The technical SEO checklist for search engines and AI search
**Source:** SEMrush — https://www.semrush.com/blog/technical-seo-checklist/
**Date:** 2026-06-23

Core checklist: confirm indexing status in Search Console/Bing Webmaster Tools (check the Pages report for exclusion reasons); fix crawl obstacles like broken redirects, server errors, and unintended robots.txt blocks; and keep Core Web Vitals within target (LCP under 2.5s, INP under 200ms, CLS under 0.1) using PageSpeed Insights. The same technical fixes that help classic search also determine whether AI systems can access the content.

**Why it matters:** Use this as a recurring checklist for Sentinal's technical audits of web-ly.co.uk: indexing status, crawl errors, and the three Core Web Vitals thresholds above.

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

### How to get your website indexed by Google
**Source:** SEMrush — https://www.semrush.com/blog/google-index/
**Date:** 2026-06-02

Recommends submitting an XML sitemap via Search Console, using the URL Inspection tool to request indexing of specific pages, and strengthening internal linking so crawlers can discover new pages. Flags common indexing blockers to check first: robots.txt errors, stray noindex tags, duplicate content, and 404s.

**Why it matters:** When web-ly.co.uk publishes a new page, submit/refresh the sitemap and request indexing via URL Inspection rather than waiting for organic discovery, and rule out robots.txt/noindex/duplicate-content issues first if a page isn't getting indexed.

---

## May 2026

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

### How To Stress-Test A Staging Environment To Surface Risks Pre-Launch – Ask An SEO
**Source:** Search Engine Journal — https://www.searchenginejournal.com/ask-an-seo-how-do-you-stress-test-a-staging-environment/573559/
**Date:** 2026-05-21

Before launching a redesign or migration, crawl the staging site with multiple user-agents (desktop, mobile, and search-engine bots) to catch rendering differences, keep staging as close to production configuration as possible so tests are meaningful, benchmark current production performance for comparison, and check known edge cases before going live.

**Why it matters:** For any Webly client redesign (or a web-ly.co.uk relaunch), crawl the staging build with a search-bot user agent before launch and compare against a benchmark of the current live site's key metrics/pages.

### SERP FAQ Removal & New Data Challenge Schema's AI Search Value
**Source:** Search Engine Journal — https://www.searchenginejournal.com/serp-faq-removal-new-data-challenge-schemas-ai-search-value/574993/
**Date:** 2026-05-16

Google discontinued FAQ rich results in the SERP, and separate Ahrefs research found adding FAQ/JSON-LD schema produced no measurable increase in AI Overview, AI Mode, or ChatGPT citations. The practical case for FAQ schema specifically as an AI-visibility tactic has weakened; direct, clearly structured prose answers in the visible HTML matter more than hidden markup.

**Why it matters:** Don't rely on FAQ schema alone to earn AI citations or rich results — keep FAQ schema for genuine FAQ content if desired, but put the real effort into clear, direct, visible answer text in the page itself.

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
