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

## Status on 2026-12-03 (after the build and the research)

Everything that does not need your accounts is built. Text and images for every form are in:

- [listings-1-extension.md](listings-1-extension.md): Chrome Web Store, Edge Add-ons, Firefox Add-ons
- [listings-2-app-stores.md](listings-2-app-stores.md): Google Play, Microsoft Store, iOS (skip)
- [listings-3-launch.md](listings-3-launch.md): Product Hunt, Show HN, six directories
- images: `marketing/store/` · extension packages: `extension/dist/*.zip`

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

- [ ] **1. Review and deploy.** Look at `/about`, `/id` and `/online-clipboard` locally, then commit and deploy. Nothing has been committed.
- [ ] **2. Create accounts today** (some have waiting periods): Chrome Web Store developer, Microsoft Partner Center (Edge and Store), Firefox Add-ons, Google Play Console, Product Hunt (must be a week old before posting).
- [ ] **3. Submit the extension** to Chrome, Edge and Firefox using listings-1. About 1 hour each.
- [ ] **4. Google Play**: build the package at pwabuilder.com with the settings in listings-2, upload it, send me the SHA-256 fingerprint, start the closed test with 12 testers.
- [ ] **5. Microsoft Store**: reserve the name, package at pwabuilder.com, submit. About 1 hour.
- [ ] **6. Directories**: the six in listings-3. About 2 hours.
- [ ] **7. Paste the live store links** into `data/store-links.ts` and deploy once.
- [ ] **8. Google Search Console**: submit the sitemap once.
- [ ] **9. Product Hunt and Show HN**: one day each, after the stores are live.
- [ ] **10. After the 14-day test**: apply for production access on Google Play.

### Open decision: Premium payment

Premium is still a manual transfer with admin approval. That is fine at this size, but it will not keep
up if a channel works. A payment link provider that supports QRIS (Mayar or Midtrans) is the one-time
fix for Indonesia. Not needed before launch.
