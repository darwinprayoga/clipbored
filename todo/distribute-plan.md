# Clipbored distribution plan (one-time-work channels only)

Written 2026-12-03. Goal: reach about 1,000 users in 6 months with no recurring marketing work.
Probabilities are judgment estimates, not measured data. No competitor traffic or pricing was verified.

## Channels

| # | Channel | Prob. | One-time effort | Notes |
|---|---|---|---|---|
| 1 | **Chrome and Edge extension** (also Firefox Add-ons, same code) | **35%** | 2–4 days to build, 1 hour per store to submit | Best pick. It gets real clipboard access, which fixes the PWA's main weakness. Store search brings traffic without posting. |
| 2 | **Google Play via TWA** (PWABuilder) | **30%** | About 1 day, plus a 14-day wait with 12 testers for a new developer account | Android is dominant in Indonesia. Store search is passive, and the $25 fee is paid once. |
| 3 | **Product Hunt launch** | **25%** | 1 day of prep and 1 launch day | A single event, but you need to answer comments that day. Best done after #1 and #2 exist so the spike has something to convert into. |
| 4 | **Landing page with SEO** (including an `/id` version) | **20%** | 1–2 days | Set up once and it compounds slowly over 6–12 months. Only works if the pages are actually written. |
| 5 | **Directories** (AlternativeTo, Uneed, BetaList, PWA directories) | **20%** | 2–3 hours | A slow trickle of traffic. Cheap enough to do regardless. |
| 6 | **Show HN** (one post) | **15%** | 1 hour, plus checking comments for a few hours | A lottery. A hit brings thousands of visits, but a weak clipboard story will be criticized. |
| 7 | **Microsoft Store (PWA listing)** | **15%** | 1–2 hours | Easy but small audience. |
| 8 | **Link from prionation.io** (banner or products page) | **15%** | 30 minutes | Audience mismatch, since those visitors are business owners. Costs almost nothing. |
| 9 | **iOS App Store via a Capacitor wrapper** | **10%** | 2–3 days, plus $99 per year | Apple often rejects thin wrappers (guideline 4.2). Only makes sense with native features such as a share extension. |

## Recommended set

1. **Do:** #1, #2, #5, #8. About a week of work in total, then no upkeep except the Play wait.
2. **Add if there is a free weekend:** #4 and #3.
3. **Skip:** #6, #7, #9.

If the channels acted independently, the chance that at least one reaches 1,000 users would be high. They all depend on the same product retention, so a realistic figure is closer to 60%. One-time channels give a steady, small number of users, not big spikes.

## Caveats

- A browser PWA cannot watch the clipboard in the background, so retention is the weak point. The extension (#1) is the biggest lever.
- Premium is a manual payment flow (request form, WhatsApp, receipt upload, admin approval). It will not scale. Keep premium free for now, or add a payment gateway before pushing traffic.

---

## Status on 2026-12-13

Everything that does not need your accounts is built, pushed to `main` and live on
`clip.prionation.io`. On 2026-12-13 you submitted the sitemap to Google Search Console and scheduled
the Product Hunt launch. Nothing has been submitted to a store yet.

Text and images for every form:

- [listings-1-extension.md](listings-1-extension.md): Chrome Web Store, Edge Add-ons, Firefox Add-ons
- [listings-2-app-stores.md](listings-2-app-stores.md): Google Play, Microsoft Store, iOS (skip)
- [listings-3-launch.md](listings-3-launch.md): Product Hunt, Show HN, six directories
- images: `marketing/store/` (store listings) and `marketing/` (share thumbnail, LinkedIn thumbnail, showcases)

### Done (built parts checked on 2026-12-04, your two submissions seen on 2026-12-13)

| # | Channel | What is done | Checked how |
|---|---|---|---|
| 1 | Browser extension | Built for Chrome, Edge and Firefox: clipboard history, right-click save, quick tasks, English and Indonesian. Colours follow the logo. | 6 browser tests pass; zips build with `node extension/build.mjs` |
| 2 | Google Play | The web app hides every upgrade screen inside the Android app; the privacy page has the account-deletion section; listing text in English and Indonesian; icon, feature graphic and 5 phone screenshots. | Test passes; `/privacy` is live |
| 4 | Landing pages and search | `/about` (English, default), `/id` (Indonesian, chosen automatically for Indonesian devices, EN / ID switch), `/online-clipboard`. Clipbored's own look: pixel night forest, logo colours, runner game under the button. All three in the sitemap. | Live: all three return 200, an Indonesian device is redirected to `/id`, the sitemap lists them |
| 8 | prionation.io link | Already linked and embedded on the Lab page. | Seen in the prionation.io code |
| – | App | The logo and the About command open the landing page. | Test passes |
| – | Images | Every store, Product Hunt and share image regenerated in the new look; LinkedIn thumbnail added (`marketing/linkedin-thumbnail-1200x627.png`). | Reviewed by eye |
| 9 | iOS | Decided: skip (US$99 a year, likely rejection). | – |
| 4 | Google Search Console | Sitemap `/sitemap.xml` submitted by you on 2026-12-13: status Success, 6 pages discovered (all six pages in the sitemap). | Your screenshot |
| 3 | Product Hunt | Launch scheduled by you for 2026-12-13 at 12:01 AM Pacific time (15:01 WIB). | Your screenshot |

### Not done: waits for you

| # | Channel | State |
|---|---|---|
| 1 | Chrome, Edge, Firefox stores | Not submitted. Needs your developer accounts. |
| 2 | Google Play | No package yet (built at pwabuilder.com, needs your signing key). `public/.well-known/assetlinks.json` does not exist yet: it needs the fingerprint from your Play Console. |
| 7 | Microsoft Store | Not submitted. Needs your Partner Center account. |
| 5 | Directories | None submitted. |
| 3 | Product Hunt launch day | Scheduled, see above. Still to do on the day: post the first comment and answer every comment. The extension and the Android app are not in the stores yet, so the page must not say they are (see the note under the checklist). |
| 6 | Show HN | Not posted. Better after the extension is live. |
| – | Install buttons on the landing page | Hidden: `data/store-links.ts` is empty until a listing is live. |

### Probabilities revised with what the research found

| # | Channel | Was | Now | Why it moved |
|---|---|---|---|---|
| 1 | Browser extension | 35% | **35%** | Confirmed as the only cheap way to get real clipboard access. Competitors sit at 4k to 100k users, so search demand exists. Built and tested. |
| 2 | Google Play | 30% | **25%** | Android is about 79% of phones in Indonesia, but the 12-tester, 14-day rule and the no-upgrade rule (Premium cannot be sold in the Play build) cost effort and income. |
| 4 | Landing pages and search | 20% | **25%** | "Online clipboard" has large search volume and small sites rank for it. Three pages are built. Slow: expect months. |
| 3 | Product Hunt | 25% | **15%** | Only featured launches reach the homepage and few are featured now. Still worth one day once the stores are live. |
| 5 | Directories | 20% | **10%** | Reports show tens to low hundreds of visits. Six are worth two hours; BetaList is paid-only now. |
| 6 | Show HN | 15% | **10%** | The typical post gets a couple of points. One hour, so still worth a try. |
| 7 | Microsoft Store | 15% | **15%** | Registration is now free for individuals, about an hour of work. |
| 8 | prionation.io link | 15% | **done** | Already linked and embedded on the Lab page. |
| 9 | iOS App Store | 10% | **skip** | US$99 every year, likely rejection as a wrapped website, needs Apple's payments. |

These are still judgment estimates of reaching about 1,000 users in 6 months, not measurements.

### Your checklist (in this order)

Money needed: about US$30 once (Chrome fee about $5, Google Play $25). Everything else is free.

- [x] **1. Review and deploy.** Pushed to `main` and live.
- [ ] **2. Create accounts today** (some have waiting periods): Chrome Web Store developer, Microsoft Partner Center (Edge and Store), Firefox Add-ons, Google Play Console, Product Hunt (must be a week old before posting).
- [ ] **3. Submit the extension** to Chrome, Edge and Firefox using listings-1. About 1 hour each. Run `node extension/build.mjs` first: the zips are not in the repo.
- [ ] **4. Google Play**: build the package at pwabuilder.com with the settings in listings-2 (package ID `io.prionation.clip`, keep the signing key safe), upload it, fill the listing and the data-safety form, start the closed test with 12 testers.
- [ ] **5. Send me the SHA-256 fingerprint** from Play Console → Setup → App integrity. I add `assetlinks.json` and you deploy: this removes the browser bar inside the Android app.
- [ ] **6. Microsoft Store**: reserve the name, package at pwabuilder.com, submit. About 1 hour. Confirm first that the Store policy allows the upgrade screen in the Windows build.
- [ ] **7. Directories**: the six in listings-3. About 2 hours.
- [x] **8. Google Search Console**: sitemap submitted on 2026-12-13 (Success, 6 pages). Nothing more to do; indexing takes days to weeks.
- [ ] **9. Paste each live store link** into `data/store-links.ts` (or send them to me) and deploy once.
- [x] **10a. Product Hunt**: launch scheduled for 2026-12-13, 12:01 AM Pacific time.
- [ ] **10b. Product Hunt launch day**: post the first comment from listings-3 right after it goes live, then answer every comment that day. Never ask for upvotes.
- [ ] **10c. Show HN**: one post, better once the extension is live.
- [ ] **11. After the 14-day test**: apply for production access on Google Play.
- [ ] **Optional. LinkedIn post**: share `https://clip.prionation.io/about`. The preview uses the new share image; if LinkedIn shows the old one, refresh it in LinkedIn's Post Inspector. `marketing/linkedin-thumbnail-1200x627.png` is there if you upload the image yourself.

**Product Hunt note.** The draft description and first comment in listings-3 mention a browser
extension and an Android app. Neither is in a store yet. Before the launch goes live, either remove
those two mentions or write "coming soon" next to them; a visitor who looks for the extension and
finds nothing is a lost install. Listings-3 now has a "stores not live yet" version of both texts.

Waiting times to expect: Chrome a few days to a few weeks, Edge up to 7 business days, Firefox days
to weeks, Microsoft Store up to 3 business days, Google Play 14 days of testing before you can go public.

### Open decision: Premium payment

Premium is still a manual transfer with admin approval. That is fine at this size, but it will not keep
up if a channel works. A payment link provider that supports QRIS (Mayar or Midtrans) is the one-time
fix for Indonesia. Not needed before launch.
