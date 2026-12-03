# Listing drafts 1: browser extension (Chrome, Edge, Firefox)

Copy-paste text for each store form. Packages and images are already built.
Limits and rules were checked on 2026-12-03 against the pages linked under each store.

## Files to upload

| What | File |
|---|---|
| Chrome and Edge package | `extension/dist/clipbored-chrome-1.0.0.zip` (rebuild: `node extension/build.mjs`) |
| Firefox package | `extension/dist/clipbored-firefox-1.0.0.zip` |
| Store icon 128 | `extension/src/icons/icon-128.png` |
| Edge logo 300×300 | `marketing/store/edge-logo-300x300.png` |
| Screenshots 1280×800 | `marketing/store/extension-1-clips-1280x800.png`, `-2-tasks-`, `-3-right-click-`, `-4-app-` |
| Chrome small promo 440×280 | `marketing/store/chrome-promo-small-440x280.png` |
| Chrome marquee 1400×560 | `marketing/store/chrome-marquee-1400x560.png` |

Shared links: homepage `https://clip.prionation.io/about`, privacy policy `https://clip.prionation.io/privacy`,
support email `consult@prionation.io`.

---

## A. Chrome Web Store

Account: one-time registration fee, paid at <https://chrome.google.com/webstore/devconsole>
(Google's page does not print the amount today; it was US$5 when last published).
Sources: [register](https://developer.chrome.com/docs/webstore/register),
[listing fields](https://developer.chrome.com/docs/webstore/cws-dashboard-listing),
[images](https://developer.chrome.com/docs/webstore/images),
[privacy tab](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy),
[review times](https://developer.chrome.com/docs/webstore/review-process).

### Store listing tab

| Field | Value |
|---|---|
| Name (from the package, max 75) | Clipbored: Clipboard History & To-Do |
| Summary (from the package, max 132) | Keep what you copy and what you need to do. Clipboard history, right-click save and quick tasks, stored in your browser. |
| Category | **Workflow & Planning** (Productivity). Second choice: Tools. |
| Language | English (Indonesian is included in the package and shows automatically) |
| Homepage URL | https://clip.prionation.io/about |
| Support URL | https://clip.prionation.io/about#faq |
| Mature content | No |

**Description**

```
Clipbored keeps the things you copy and the things you need to do in one small window in your toolbar.

CLIPBOARD HISTORY
• Open the window and what you just copied is saved (you can turn this off and save by hand).
• Click any clip to copy it back.
• Pin the clips you use every day. Pinned clips are never removed.
• Search your history. Links, emails and colour codes are labelled.
• Keeps your latest 200 clips.

RIGHT-CLICK SAVE
• Select text on any page, right-click, "Save selection to Clipbored".
• Save a link, an image address or the page address the same way.
• "Add selection as a task" turns a sentence into a to-do.

QUICK TASKS
• Add a task in a second, tick it when it is done.
• Turn any clip into a task with one click.

PRIVATE BY DESIGN
• Everything is stored in your browser. No account. Nothing is sent to a server.
• Text that looks like a password, a card number or an API key is skipped (you can change this).
• The extension does not read pages you visit and asks for no site access.
• Export everything as a file, or clear it, at any time.

WORKS WITH THE CLIPBORED APP (optional)
Send a clip or a task to the free Clipbored web app at clip.prionation.io to keep it on your phone, add deadlines and reminders. The extension works fully without it.

Keyboard shortcut: Alt+Shift+V opens the window.
Languages: English, Bahasa Indonesia.

Made by PRIONATION.io. Questions: consult@prionation.io
```

### Privacy tab

**Single purpose**

```
Clipbored saves text the user copies or selects into a local clipboard history and a simple task list, shown in the toolbar window, so the user can find it and copy it back later.
```

**Permission justifications**

| Permission | Justification |
|---|---|
| storage | Stores the user's clipboard history, tasks and two settings on the device with chrome.storage.local. Nothing is stored remotely. |
| contextMenus | Adds the right-click entries "Save selection to Clipbored", "Add selection as a task", "Save link", "Save image address" and "Save page address". These are the main way to save content from a page. |
| clipboardRead | Reads the clipboard only when the user opens the toolbar window (with "save what I copied" on) or presses "Save clipboard", to add that text to the history. The clipboard is never read in the background. |
| clipboardWrite | Copies a saved clip back to the clipboard when the user clicks it. |
| Host permissions | None requested. |
| Remote code | **No, I am not using remote code.** All scripts are in the package. |

**Data usage** (tick these)

- Collected data types: tick **none**. The history stays in `chrome.storage.local` on the device and is not sent to the developer or anyone else. (If the form insists that locally handled data be declared, tick "Website content" and state in the justification that it never leaves the device.)
- Certify all three statements: not sold to third parties; not used for purposes unrelated to the single purpose; not used for creditworthiness or lending.
- Privacy policy URL: `https://clip.prionation.io/privacy`

### Distribution tab

Visibility: Public. Regions: all. Pricing: free, no in-app purchases.

### Notes for the review

- The install warning will read "Read data you copy and paste". That is expected for `clipboardRead` and is explained in the description.
- The policy against extensions that only open a website does not apply: the history, search, pins and tasks all work inside the extension without the web app ([minimum functionality](https://developer.chrome.com/docs/webstore/program-policies/minimum-functionality)).
- Review normally takes a few days and can take a few weeks.

---

## B. Microsoft Edge Add-ons

Account: free. Register at <https://partner.microsoft.com/dashboard/microsoftedge/public/login>.
Sources: [publish](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension),
[developer account](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/create-dev-account).

Upload the same Chrome zip. Its text never mentions Chrome, which Edge requires.

| Field | Value |
|---|---|
| Display name | Clipbored: Clipboard History & To-Do |
| Category | Productivity |
| Short description | (from the package) |
| Description (250 to 10,000 chars) | Use the Chrome description above unchanged |
| Extension logo 300×300 | `marketing/store/edge-logo-300x300.png` |
| Small promotional tile 440×280 | `marketing/store/chrome-promo-small-440x280.png` |
| Screenshots (up to 6) | the four `extension-*-1280x800.png` files |
| Search terms (max 7) | clipboard history, clipboard manager, copy paste, to-do list, task list, notes, productivity |
| Website | https://clip.prionation.io/about |
| Privacy policy | https://clip.prionation.io/privacy |
| Support contact | consult@prionation.io |
| Mature content | No |
| Visibility / markets | Public, all markets |

**Notes for certification**

```
No account or test credentials are needed. The extension works offline and makes no network requests.
To test: copy any text, click the toolbar icon (the copied text appears in the list), click a clip to copy it back.
Select text on any page and right-click to see the "Save selection to Clipbored" and "Add selection as a task" entries.
"Send to the Clipbored app" opens https://clip.prionation.io in a new tab only when the user clicks it.
clipboardRead is used only when the window is opened or "Save clipboard" is pressed.
```

Review takes up to 7 business days.

---

## C. Firefox Add-ons (AMO)

Account: free. Submit at <https://addons.mozilla.org/developers/addon/submit/distribution> and choose "On this site".
Sources: [submitting](https://extensionworkshop.com/documentation/publish/submitting-an-add-on/),
[data consent](https://extensionworkshop.com/documentation/develop/firefox-builtin-data-consent/),
[source code rule](https://extensionworkshop.com/documentation/publish/source-code-submission/),
[listing advice](https://extensionworkshop.com/documentation/develop/create-an-appealing-listing/).

| Field | Value |
|---|---|
| Name | Clipbored: Clipboard History & To-Do |
| Add-on URL slug | clipbored |
| Summary (max 250) | Keep what you copy and what you need to do in one toolbar window. Clipboard history with search and pins, right-click save, and quick tasks. Stored in your browser, no account, nothing sent anywhere. |
| Description | Use the Chrome description above unchanged |
| Categories (max 2) | **Other** (AMO has no productivity category; none of the others fit) |
| Tags | clipboard, productivity, tasks |
| Support email | consult@prionation.io |
| Support website | https://clip.prionation.io/about#faq |
| Homepage | https://clip.prionation.io/about |
| License | All Rights Reserved (or MIT if you want the code open) |
| Privacy policy | Yes: paste the "Browser extension" section of https://clip.prionation.io/privacy |
| Screenshots | the four `extension-*-1280x800.png` files |
| Compatibility | Firefox desktop only (the package sets Firefox 140 or later) |

Answer **No** to "Do you need to submit source code?": the package is plain, unminified JavaScript with no build step that changes the code.

The package already declares that it collects no data (`data_collection_permissions: none`), which AMO has required for new add-ons since 3 November 2025.

**Notes to reviewer**

```
Plain JavaScript, no bundler, no minifier, no remote code, no network requests.
No account needed. Test: copy text, open the toolbar popup, the text is listed; click it to copy back.
Right-click a selection for "Save selection to Clipbored" / "Add selection as a task".
clipboardRead is used only on popup open (optional setting) and on the "Save clipboard" button.
"Send to the Clipbored app" opens https://clip.prionation.io/?text=... in a new tab on user click only.
```

Review takes from a few days to a few weeks.

---

## After each listing goes live

Paste the public listing link into `data/store-links.ts` (`chrome`, `edge`, `firefox`). The landing pages
then show an install link for it automatically. Deploy once all three are in.
