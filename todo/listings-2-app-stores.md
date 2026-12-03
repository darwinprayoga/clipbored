# Listing drafts 2: app stores (Google Play, Microsoft Store, iOS)

Copy-paste text for each store form. Checked on 2026-12-03 against the pages linked in each section.

---

## A. Google Play (Android app made from the web app)

### What is ready

- The web app hides every upgrade and payment screen when it runs inside the Play app
  (`lib/store-build.ts`). Play forbids selling a digital upgrade outside Play Billing, and also
  forbids pointing to another way to pay
  ([Payments policy](https://support.google.com/googleplay/android-developer/answer/9858738?hl=en)).
  A signed-in Premium user still gets sync in the Play app; that is allowed.
- An account-deletion page: `https://clip.prionation.io/privacy#delete-account`
  ([required](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en)).
- Images in `marketing/store/`: `play-icon-512x512.png`, `play-feature-1024x500.jpg`,
  `play-phone-1…5-*.png` (1080×1920).

### What only you can do

1. Create a Play Console account: US$25 once, identity check
   ([link](https://support.google.com/googleplay/android-developer/answer/6112435?hl=en)).
2. Build the package at <https://www.pwabuilder.com> (no Android tools needed): enter
   `https://clip.prionation.io`, choose **Package for stores → Android**, and set:

   | Setting | Value |
   |---|---|
   | Package ID | `io.prionation.clip` (must be exactly this: the app checks for it) |
   | App name / launcher name | Clipbored |
   | Version / version code | 1.0.0 / 1 |
   | Host / start URL | clip.prionation.io / `/` |
   | Display mode | Standalone |
   | Signing key | "Create new". **Keep the downloaded key file and passwords safe**: without them you cannot update the app. |
   | Notifications | On (the app has task reminders) |
   | Play Billing | Off |

   Upload the `.aab` file to Play Console
   ([PWABuilder Android guide](https://docs.pwabuilder.com/#/builder/android)).
3. Remove the browser bar inside the app: in Play Console open **Setup → App integrity → App signing**,
   copy the **SHA-256 certificate fingerprint**, and send it to me (or put it in
   `public/.well-known/assetlinks.json`, template below) and deploy
   ([how it works](https://docs.pwabuilder.com/#/builder/asset-links-faq)).

   ```json
   [{
     "relation": ["delegate_permission/common.handle_all_urls"],
     "target": {
       "namespace": "android_app",
       "package_name": "io.prionation.clip",
       "sha256_cert_fingerprints": ["PASTE_SHA256_FROM_PLAY_CONSOLE"]
     }
   }]
   ```
4. New personal accounts must run a closed test with **12 testers opted in for 14 days in a row**
   before the app can go public
   ([rule](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en)).
   Create a closed-testing track, add 12 Gmail addresses, send them the opt-in link, and wait.
   An organisation account (with a D-U-N-S number) skips this.

### Main store listing

| Field | English (default) | Bahasa Indonesia |
|---|---|---|
| App name (max 30) | Clipbored: Clipboard & To-Do | Clipbored: Clipboard & To-Do |
| Short description (max 80) | Clipboard history and a to-do list in one app. Free, offline, no account. | Riwayat clipboard dan daftar tugas dalam satu aplikasi. Gratis, bisa offline. |

**Full description, English** (max 4000)

```
Clipbored keeps the two things you reach for all day in one place: what you copied, and what you need to do.

CLIPBOARD
• Paste anything into Clipbored and it is kept in your history.
• Search it, pin it, tag it. Links and colour codes are recognised.
• Share text from any app to Clipbored to save it.
• Text that looks like a password or a card number is not saved.

TO-DO
• Add a task by typing: "Call Evan tomorrow 4pm p1" becomes a task with a deadline and a priority.
• Reminders arrive even when the app is closed.
• Tasks due today are counted on the tab.
• Archive what is done, bring it back when you need it.

MADE TO BE QUICK
• Opens straight to your clipboard and tasks. No sign-up screen.
• Works offline. Your data is stored on your device.
• Themes with character: retro pixel, paper, cards, pop, blueprint, light and dark.
• Five languages: English, Bahasa Indonesia, Español, Français, 中文.

PRIVATE
• No account needed. Without an account, your clips and tasks stay on your phone.
• Sign in with Google only if you want your account connected.
• Delete your data at any time from Profile > Data.

Clipbored is made by PRIONATION.io.
Questions or ideas: consult@prionation.io
```

**Full description, Bahasa Indonesia**

```
Clipbored menyimpan dua hal yang paling sering Anda butuhkan dalam satu tempat: apa yang Anda salin, dan apa yang harus Anda kerjakan.

CLIPBOARD
• Tempel apa saja ke Clipbored dan semuanya tersimpan di riwayat.
• Cari, sematkan, beri tag. Tautan dan kode warna dikenali otomatis.
• Bagikan teks dari aplikasi lain ke Clipbored untuk menyimpannya.
• Teks yang terlihat seperti kata sandi atau nomor kartu tidak disimpan.

DAFTAR TUGAS
• Tambah tugas dengan mengetik: "Telepon Evan besok jam 4 p1" menjadi tugas dengan tenggat dan prioritas.
• Pengingat tetap datang walau aplikasi ditutup.
• Tugas yang jatuh tempo hari ini dihitung di tab.
• Arsipkan yang sudah selesai, kembalikan kapan saja.

DIBUAT SERBA CEPAT
• Langsung terbuka ke clipboard dan tugas Anda. Tanpa layar pendaftaran.
• Bisa dipakai offline. Data tersimpan di perangkat Anda.
• Tema berkarakter: piksel retro, kertas, kartu, pop, blueprint, terang dan gelap.
• Lima bahasa: English, Bahasa Indonesia, Español, Français, 中文.

PRIVASI
• Tidak perlu akun. Tanpa akun, clip dan tugas Anda tetap di ponsel.
• Masuk dengan Google hanya jika Anda ingin menghubungkan akun.
• Hapus data Anda kapan saja dari Profil > Data.

Clipbored dibuat oleh PRIONATION.io.
Pertanyaan atau saran: consult@prionation.io
```

Do not mention Premium, prices or payment anywhere in the Play listing.

### Store settings

| Field | Value |
|---|---|
| App or game | App |
| Category | Productivity |
| Tags (max 5) | Productivity, Notes, To-do list, Task management, Clipboard (pick the closest that the list offers) |
| Email | consult@prionation.io |
| Website | https://clip.prionation.io/about |
| Privacy policy | https://clip.prionation.io/privacy |
| Free or paid | Free |
| Countries | All |
| Contains ads | No |

### App content forms

| Form | Answer |
|---|---|
| App access | "All functionality is available without special access" (sign-in is optional) |
| Ads | No |
| Content rating (IARC) | Category: Utility / Productivity. No violence, sexual content, gambling, drugs. Users cannot talk to each other. No location sharing. Expected rating: Everyone / 3+. |
| Target audience | 18 and over (simplest: avoids the families rules) |
| News app, health app, government app, financial features | No to all |
| Account deletion | Web link: https://clip.prionation.io/privacy#delete-account |

**Data safety**
([form guide](https://support.google.com/googleplay/android-developer/answer/10787469))

| Question | Answer |
|---|---|
| Does the app collect or share user data? | Yes |
| Is all data encrypted in transit? | Yes |
| Can users ask for deletion? | Yes |
| Personal info → Email address, Name | Collected, **optional** (only on Google sign-in). Purpose: Account management. Not shared. |
| Personal info → User IDs | Collected, optional. Purpose: Account management. Not shared. |
| App activity → Other user-generated content (clips, tasks) | Collected, **optional** (only when a signed-in account syncs). Purpose: App functionality. Not shared. |
| App activity → App interactions | Collected (anonymous page-view analytics by the hosting provider). Purpose: Analytics. Not shared. |
| Device or other IDs | Collected, optional (the push-notification address, only if reminders are turned on). Purpose: App functionality. |
| Everything else (location, contacts, photos, files, financial, health, messages) | Not collected |

Check this table against what the live app really does before you submit; you sign it as the developer.

### Technical requirement

The package must target the current Android API level
([rule](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en)).
PWABuilder sets this for you; if Play Console rejects the upload for the target level, build again at
pwabuilder.com (it is updated when the rule moves).

### After it is live

Put the Play link in `data/store-links.ts` (`googlePlay`) and deploy.

---

## B. Microsoft Store (Windows)

Account: free for individuals at <https://storedeveloper.microsoft.com>
([details](https://learn.microsoft.com/en-us/windows/apps/publish/partner-center/open-a-developer-account)).

Steps (about one hour):

1. Partner Center → Apps and games → New product → MSIX or PWA app → reserve the name **Clipbored**.
2. On the product's **Product identity** page copy three values: Package ID, Publisher ID, Publisher display name.
3. <https://www.pwabuilder.com> → `https://clip.prionation.io` → Package for stores → **Windows** → paste the three
   values → download ([guide](https://docs.pwabuilder.com/#/builder/windows)).
4. Upload the `.msixbundle` and the `.classic.appxbundle` in Partner Center → Packages.

| Field | Value |
|---|---|
| Category | Productivity |
| Price | Free |
| Markets | All |
| Age rating questionnaire | Utility/productivity, no user-to-user communication, no objectionable content |
| Privacy policy URL | https://clip.prionation.io/privacy |
| Website | https://clip.prionation.io/about |
| Support contact | consult@prionation.io |
| Short description | Clipboard history and a to-do list in one app. Free, offline, no account needed. |
| Screenshots (1 to 10, 1366×768 or larger) | `marketing/store/desktop-1920x1080.png`, plus `producthunt-1…4` if you want more |
| Store logo | `public/icon-512x512.png` (PWABuilder also puts logos in the package) |
| Search terms (max 7) | clipboard, clipboard history, to-do, tasks, notes, productivity, reminders |
| Product features (max 20) | Clipboard history with search, pins and tags · Add tasks by typing a sentence · Reminders · Works offline · No account needed · Retro and modern themes · Five languages |

**Description**

```
Clipbored keeps the two things you reach for all day in one window: what you copied, and what you need to do.

Paste anything and it is kept in a searchable history with pins and tags. Add a task by typing a sentence such as "Call Evan tomorrow 4pm p1" and it gets a deadline and a priority. On a wide screen the clipboard and the to-do list sit side by side, and a command palette (Ctrl+K) reaches everything from the keyboard.

Clipbored works offline and needs no account: your data is stored on your device. Choose from light, dark and character themes including retro pixel, paper and blueprint. Available in English, Bahasa Indonesia, Español, Français and 中文.

Made by PRIONATION.io.
```

**Notes for certification**

```
This is a Progressive Web App packaged with PWABuilder. No account or test credentials are needed; all features work without signing in.
```

Certification takes up to 3 business days
([process](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/app-certification-process)).
Then put the link in `data/store-links.ts` (`microsoftStore`).

Note: Premium is sold outside the Store. Microsoft allows apps to use their own payment system for
non-game apps, so the upgrade screen can stay in the Windows build.

---

## C. iOS App Store: skip for now

Recommendation: **do not do this**. Reasons:

- US$99 every year ([programme](https://developer.apple.com/programs/whats-included/)), against a one-time-work rule.
- Apple rejects apps that are only a website in a wrapper
  ([guideline 4.2, minimum functionality](https://developer.apple.com/app-store/review/guidelines/)).
- Premium would need Apple's in-app purchase (guideline 3.1.1), a new payment build.
- PWABuilder's iOS packager is experimental and no longer actively maintained
  ([repository](https://github.com/pwa-builder/pwabuilder-ios-app-store)).

iPhone users can already install the app from Safari (Share → Add to Home Screen); the landing page FAQ says so.
Revisit only if Android and the extension show real demand.
