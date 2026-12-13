# Listing drafts 3: launch posts and directories

Copy-paste text for Product Hunt, Show HN and each directory. Checked on 2026-12-03 against the pages
linked in each section. Each of these is done once; none needs upkeep after the first day.

Shared facts to reuse in any form:

| Field | Value |
|---|---|
| Name | Clipbored |
| URL | https://clip.prionation.io/about (landing) · https://clip.prionation.io (app) |
| One line | Clipboard history and a to-do list in one free, offline app. |
| Category | Productivity |
| Pricing | Free. Optional Premium for sync across devices. |
| Platforms | Web (installable), Android, Windows, Chrome / Edge / Firefox extension |
| Maker | PRIONATION.io · consult@prionation.io |
| Alternatives to name | Clipboard History Pro, Pushbullet, Google Keep, Todoist, Microsoft To Do |
| Logo | `public/icon-512x512.png` (240×240: `marketing/store/producthunt-logo-240x240.png`) |
| Screenshots | `marketing/store/producthunt-1…4-1270x760.png`, `marketing/store/desktop-1920x1080.png` |

---

## A. Product Hunt

Do this **after** the extension and the Play app are live, so the visit has something to install.

Rules that matter
([how it works](https://help.producthunt.com/en/articles/17734306-1-how-product-hunt-works),
[product page](https://help.producthunt.com/en/articles/17834537-4-build-your-product-page),
[promotion rules](https://help.producthunt.com/en/articles/17734384-5-how-to-promote-your-launch-and-what-to-avoid),
[featuring](https://help.producthunt.com/en/articles/9883485-product-hunt-featuring-guidelines)):

- A new account must be at least one week old before it can post. **Create the account today.**
- The day starts at 12:01 AM Pacific time (15:01 WIB). Schedule the launch for that minute.
- Only launches the Product Hunt team features appear on the homepage; most are not featured. Treat the homepage as a bonus.
- Never ask for upvotes. Ask people to "take a look and leave feedback".
- A Saturday or Sunday has fewer strong competitors ([2026 analysis](https://www.producthunt.com/p/databox/i-ve-analyzed-all-2026-ph-launches-to-find-the-best-day-to-launch-saturday-wins-and-it-s-not-close-2)).

| Field | Value |
|---|---|
| Name (max 40) | Clipbored |
| Tagline (max 60) | Clipboard history and to-do in one free, offline app |
| Link | https://clip.prionation.io/about?ref=producthunt |
| Tags (max 3) | Productivity, Task Management, Chrome Extensions |
| Pricing | Free (with paid options) |
| Thumbnail 240×240 | `marketing/store/producthunt-logo-240x240.png` |
| Gallery 1270×760 | `producthunt-1` (first, it is the social preview), `-2`, `-3`, `-4` |
| Makers | you |

**Description** (max 500)

```
Clipbored keeps what you copy and what you need to do in one place. Paste anything into a searchable history with pins and tags. Type "Call Evan tomorrow 4pm p1" and get a task with a deadline and a priority. It opens straight to your stuff: no sign-up, works offline, data stays on your device. There is a browser extension for right-click saving, an Android app, and themes from retro pixel to blueprint. Free.
```

**First comment** (post it yourself right after launch)

```
Hi Product Hunt, I'm the maker of Clipbored.

I kept two tabs open all day: a notes page where I dumped things I copied, and a to-do list. Half of my tasks started as something I had copied (a link to review, a line from a chat, an order number), so I put the two side by side.

What it does:
• Clipboard history you can search, pin and tag
• Tasks you add by typing a sentence: "Call Evan tomorrow 4pm p1"
• A browser extension: select text, right-click, save it or make it a task
• Works offline, no account, data stays on your device
• Reminders, a command palette, and themes (the retro pixel one is my favourite)

What it does not do: a web app cannot watch your clipboard in the background, so you paste into it or use the extension. I would rather say that here than have you find out.

It is free. There is an optional Premium for syncing between devices.

I would love to hear what is missing for you to use it daily, and whether the clipboard + to-do pairing makes sense to you or feels like two apps glued together.
```

### If the stores are not live yet on launch day

Use these in place of the two texts above. They promise only what a visitor can use today.

**Description** (max 500)

```
Clipbored keeps what you copy and what you need to do in one place. Paste anything into a searchable history with pins and tags. Type "Call Evan tomorrow 4pm p1" and get a task with a deadline and a priority. It opens straight to your stuff: no sign-up, works offline, data stays on your device. Install it from the browser on any phone or computer, and pick a theme from retro pixel to blueprint. Free.
```

**First comment**

```
Hi Product Hunt, I'm the maker of Clipbored.

I kept two tabs open all day: a notes page where I dumped things I copied, and a to-do list. Half of my tasks started as something I had copied (a link to review, a line from a chat, an order number), so I put the two side by side.

What it does:
• Clipboard history you can search, pin and tag
• Tasks you add by typing a sentence: "Call Evan tomorrow 4pm p1"
• Works offline, no account, data stays on your device
• Installs from the browser on a phone or a computer
• Reminders, a command palette, and themes (the retro pixel one is my favourite)

What it does not do yet: a web app cannot watch your clipboard in the background, so you paste into it. A browser extension for Chrome, Edge and Firefox (select text, right-click, save) and an Android app are built and coming to the stores soon.

It is free. There is an optional Premium for syncing between devices.

I would love to hear what is missing for you to use it daily, and whether the clipboard + to-do pairing makes sense to you or feels like two apps glued together.
```

On launch day: answer every comment within a few hours. That is the whole job.

---

## B. Show HN

One post. Rules ([Show HN](https://news.ycombinator.com/showhn.html)): it must be something people can
try without signing up (it is), no marketing language in the title, stay around to answer.
Most Show HN posts get a handful of points; treat this as a lottery ticket that costs an hour.
Post on a weekday morning US time or Sunday night UTC, when you can answer for 3 to 4 hours.

**Title** (max 80)

```
Show HN: Clipbored – clipboard history and a to-do list in one local-first PWA
```

**URL**: `https://clip.prionation.io`

**Text** (first comment, post it right away)

```
I built this because most of my to-dos start life as something I copied: a link to review, a line from a chat, an order number. I had a scratch page for pasted text and a separate task app, so I put them side by side.

How it works:
- Local-first: everything is in localStorage, the app works offline as a PWA, and there is no account wall. Sync is optional.
- Clipboard history with search, pins, tags, and detection of links and colour codes. Text that looks like a secret (API keys, card numbers) is not stored.
- Tasks with natural-language quick add ("Call Evan tomorrow 4pm p1"), reminders via web push, and a command palette (Ctrl/Cmd+K).
- An MV3 extension for Chrome, Edge and Firefox with no host permissions and no content scripts: it only uses context menus and reads the clipboard when you open the popup.

The honest limitation: a web page cannot monitor the clipboard in the background, so on the web you paste into it; the extension and the Android share target are how I work around that. I would like to hear whether that is good enough in practice, or a deal-breaker.

Stack: Next.js, React, Tailwind, Supabase for the optional sync.
```

If the extension is not live yet, delete that bullet.

---

## C. Directories

Evidence that directories bring users is weak: reports range from tens to low hundreds of visits
([one maker's 160-directory test](https://www.indiehackers.com/post/what-160-directory-submissions-actually-did-for-our-b2b-saas-numbers-inside-41eeb64b04)).
Do the six below (about two hours in total) and stop. They are worth it mostly for the permanent links.

### 1. AlternativeTo — <https://alternativeto.net> (free; optional US$5 to skip the queue, [FAQ](https://alternativeto.net/faq/))

| Field | Value |
|---|---|
| Name | Clipbored |
| Website | https://clip.prionation.io/about |
| License / cost | Proprietary · Freemium |
| Platforms | Online, Android, Windows, Google Chrome, Microsoft Edge, Firefox |
| Categories | Office & Productivity |
| Tags | clipboard-manager, todo-list, task-management, local-first, pwa |
| Alternative to | Clipboard History Pro, Pushbullet, Google Keep, Todoist, Microsoft To Do |

```
Clipbored is a clipboard history and a to-do list in one app. Paste anything into a searchable history with pins and tags, and add tasks by typing a sentence such as "Call Evan tomorrow 4pm p1". It works offline, needs no account and stores data on your device. A browser extension saves selected text from the right-click menu.
```

### 2. PWA Store — <https://pwastore.io/submit> (free)

Enter the URL `https://clip.prionation.io`; it reads the name, icon and description from the app itself. Category: Productivity.

### 3. SaaSHub — <https://www.saashub.com> (free)

| Field | Value |
|---|---|
| Name | Clipbored |
| Tagline | Clipboard history and a to-do list in one free, offline app |
| Categories | Productivity, Task Management, Note Taking |
| Competitors | Todoist, Google Keep, Pushbullet |

Description: use the AlternativeTo text.

### 4. Peerlist Launchpad — <https://peerlist.io> (free; launches run weekly from Monday, [guide](https://help.peerlist.io/individual/launchpad/how-to-launch-a-project-on-peerlist-launchpad))

| Field | Value |
|---|---|
| Project name | Clipbored |
| Tagline | Clipboard history and to-do in one free, offline app |
| Category | Productivity |
| Images | `producthunt-1…4-1270x760.png` |

Description: use the Product Hunt description.

### 5. Uneed — <https://www.uneed.best/submit-a-tool> (free queue, the wait is roughly two months; [pricing](https://www.uneed.best/pricing))

| Field | Value |
|---|---|
| Name | Clipbored |
| Tagline | Clipboard history and to-do in one free, offline app |
| Category | Productivity |
| Pricing | Freemium |

Description: use the Product Hunt description. Choose the free queue and forget about it.

### 6. Indie Hackers product page — <https://www.indiehackers.com/products> (free)

| Field | Value |
|---|---|
| Name | Clipbored |
| Tagline | Clipboard history and a to-do list in one free, offline app |
| Tags | Productivity, Solo founder, B2C |

```
I kept a scratch page for things I copied and a separate to-do app, and half my tasks started as something I had copied. Clipbored puts both in one local-first web app, with a browser extension and an Android app. Free, no account needed.
```

### Skip

BetaList (paid submissions only now, [FAQ](https://betalist.com/faq)), DevHunt (developer tools only),
Startup Stash, Fazier's free tier, TinyLaunch, and the old PWA directories that no longer update.
MicroLaunch and Launching Next are optional extras if you still have ten minutes.

---

## D. Already done, no action

- **prionation.io link**: the Lab page of prionation.io already links to and embeds the app.
- **Landing pages and search**: `/about` (English), `/id` (Bahasa Indonesia, chosen automatically for
  Indonesian devices, with an EN / ID switch) and `/online-clipboard` are built and in the sitemap.
  After you deploy, submit `https://clip.prionation.io/sitemap.xml` in Google Search Console once.
