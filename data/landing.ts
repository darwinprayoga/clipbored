import { builtInThemes } from "./themes";

/** Copy for the public landing pages (app/about, app/id, app/online-clipboard). */
export type LandingContent = {
  path: string;
  lang: "en" | "id";
  metaTitle: string;
  metaDescription: string;
  nav: { features: string; privacy: string; faq: string; open: string };
  eyebrow: string;
  kickers: { steps: string; bento: string; faq: string };
  /** The page's h1: one short line above the wordmark. */
  h1: string;
  cta: string;
  ctaNote: string;
  /** Three steps beside the product shots: history, quick add, command palette. */
  stepsTitle: string;
  steps: [Step, Step, Step];
  /** Four cards: install/offline, themes, extension, share and sync. */
  bentoTitle: string;
  bento: [Card, Card, Card, Card];
  privacyTitle: [string, string];
  privacyBody: string;
  privacyLink: string;
  chips: [string, string][];
  faqTitle: string;
  faq: { q: string; a: string }[];
  closingTitle: string;
  storesTitle: string;
  footer: { product: string; pages: string; legal: string; madeBy: string; by: string; project: string };
  links: { product: Link[]; pages: Link[]; legal: Link[] };
  alt: { desktop: string; history: string; quickAdd: string; palette: string; phone: string; themes: string; extension: string };
};
type Step = { title: string; body: string };
type Card = { label: string; body: string };
type Link = { href: string; label: string };

const THEMES = builtInThemes.length;

const altEn = {
  desktop: "Clipbored on a desktop: clipboard with history on the left, to-do list on the right",
  history: "Clipboard history with search, pins, tags and filters",
  quickAdd: "A task being added by typing “Call Evan tomorrow 4pm p1”",
  palette: "The command palette offering to add a task or save a clip",
  phone: "Clipbored on a phone",
  themes: "Three phones showing different Clipbored themes",
  extension: "The Clipbored browser extension window with saved clips",
};

export const aboutEn: LandingContent = {
  path: "/about",
  lang: "en",
  metaTitle: "Clipbored: free clipboard history and to-do list in one app",
  metaDescription:
    "Clipbored keeps what you copy and what you need to do in one place. Clipboard history with search, pins and tags, a to-do list you fill by typing, offline, no account needed.",
  nav: { features: "Features", privacy: "Privacy", faq: "Questions", open: "Open Clipbored" },
  eyebrow: "your daily hand",
  kickers: { steps: "how it plays", bento: "power-ups", faq: "help" },
  h1: "Clipboard history and a to-do list in one app",
  cta: "Open Clipbored for free",
  ctaNote: "Runs in your browser. No account, nothing to install.",
  stepsTitle: "What you copy, next to what you owe",
  steps: [
    {
      title: "A clipboard that remembers",
      body: "Every clip you save goes into a history you can search. Pin the ones you reuse, tag them by project, and filter by links, colours, emails or images.",
    },
    {
      title: "Tasks you add by typing",
      body: "Type “Call Evan tomorrow 4pm p1” and you get a task with a deadline and a priority. Tasks due today are counted on the tab and on the app icon.",
    },
    {
      title: "Everything from the keyboard",
      body: "Ctrl or Cmd + K opens a command palette that runs any action, finds a clip, or captures a new task without touching the mouse.",
    },
  ],
  bentoTitle: "Built for the small stuff of a workday",
  bento: [
    {
      label: "Offline",
      body: "Clipbored is a web app you can install. Add it to your home screen or desktop and it opens without a connection. On a phone, any app can share text straight into it.",
    },
    {
      label: `${THEMES} themes`,
      body: "A clean workspace, a retro handheld, 3D cards, or a pixel mascot that follows your clicks. Or build your own palette.",
    },
    {
      label: "Browser extension",
      body: "Right-click a selection to save it, or open the toolbar window and your latest copy is kept. Quick tasks sit next to your clips.",
    },
    {
      label: "Reminders and sync",
      body: "Sign in to get a notification 15 minutes before a deadline, even with the app closed. Premium adds cloud sync between your devices.",
    },
  ],
  privacyTitle: ["Private by default", "with you in control"],
  privacyBody:
    "Without an account, your clips and tasks are stored in your browser on your device and nothing is sent to a server. Sync is off until you turn it on, and you can export or delete everything at any time.",
  privacyLink: "Read the privacy summary",
  chips: [
    ["Account", "Optional"],
    ["Ads", "Off"],
    ["Trackers", "Off"],
    ["Works offline", "On"],
    ["Skip passwords and keys", "On"],
    ["Cloud sync", "Your choice"],
    ["Export backup", "On"],
    ["Selling data", "Never"],
  ],
  faqTitle: "Questions",
  faq: [
    {
      q: "Is Clipbored free?",
      a: "Yes. The app is free to use on your device, with no ads. Premium is an optional paid plan that adds cloud sync between devices.",
    },
    {
      q: "Do I need an account?",
      a: "No. The clipboard, history, tasks and themes all work without one. An account is only needed for reminders that arrive while the app is closed, and for cloud sync.",
    },
    {
      q: "Where is my data stored?",
      a: "In your browser, on your device. If you turn on cloud sync, your clips and tasks are also stored on our server so they can reach your other devices. You can export a backup or delete your account in Profile > Data.",
    },
    {
      q: "Does it record everything I copy automatically?",
      a: "No. A website is not allowed to watch your clipboard in the background, so Clipbored saves what you paste, type or share into it. The browser extension adds a right-click “Save selection to Clipbored” and saves your latest copy when you open it.",
    },
    {
      q: "Which devices does it work on?",
      a: "Any device with a modern browser: Android, iPhone, iPad, Windows, Mac, Linux and Chromebook. You can install it from the browser menu.",
    },
    {
      q: "Which languages are supported?",
      a: "English, Indonesian, Spanish, French and Chinese.",
    },
  ],
  closingTitle: "Ready for a lighter day?",
  storesTitle: "Also on",
  footer: { product: "Product", pages: "Pages", legal: "Legal", madeBy: "Designed and built by", by: "by", project: "A PRIONATION.io project" },
  links: {
    product: [
      { href: "/", label: "Open the app" },
      { href: "#features", label: "Features" },
      { href: "#faq", label: "Questions" },
    ],
    pages: [
      { href: "/online-clipboard", label: "Online clipboard" },
      { href: "/id?lang=id", label: "Bahasa Indonesia" },
    ],
    legal: [
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
  alt: altEn,
};

export const aboutId: LandingContent = {
  path: "/id",
  lang: "id",
  metaTitle: "Clipbored: clipboard manager dan to-do list gratis dalam satu aplikasi",
  metaDescription:
    "Clipbored menyimpan yang kamu salin dan yang harus kamu kerjakan di satu tempat. Riwayat clipboard dengan pencarian, pin dan tag, to-do list, bisa offline, tanpa akun.",
  nav: { features: "Fitur", privacy: "Privasi", faq: "Pertanyaan", open: "Buka Clipbored" },
  eyebrow: "teman kerja harianmu",
  kickers: { steps: "cara main", bento: "power-up", faq: "bantuan" },
  h1: "Riwayat clipboard dan to-do list dalam satu aplikasi",
  cta: "Buka Clipbored, gratis",
  ctaNote: "Jalan di browser. Tanpa akun, tanpa instal.",
  stepsTitle: "Yang kamu salin, di samping yang harus kamu kerjakan",
  steps: [
    {
      title: "Clipboard yang mengingat",
      body: "Setiap klip yang kamu simpan masuk ke riwayat yang bisa dicari. Beri pin pada yang sering dipakai, beri tag per proyek, dan saring menurut tautan, warna, email, atau gambar.",
    },
    {
      title: "Tambah tugas cukup dengan mengetik",
      body: "Ketik “Telepon Evan besok 16.00 p1” dan jadilah tugas dengan tenggat dan prioritas. Tugas yang jatuh tempo hari ini dihitung di tab dan di ikon aplikasi.",
    },
    {
      title: "Semua bisa dari keyboard",
      body: "Ctrl atau Cmd + K membuka palet perintah untuk menjalankan aksi, mencari klip, atau mencatat tugas baru tanpa mouse.",
    },
  ],
  bentoTitle: "Dibuat untuk hal-hal kecil di hari kerja",
  bento: [
    {
      label: "Offline",
      body: "Clipbored adalah aplikasi web yang bisa dipasang. Tambahkan ke layar utama atau desktop dan aplikasi tetap terbuka tanpa koneksi. Di ponsel, aplikasi lain bisa membagikan teks langsung ke Clipbored.",
    },
    {
      label: `${THEMES} tema`,
      body: "Tampilan kerja yang bersih, konsol retro, kartu 3D, atau maskot piksel yang mengikuti klikmu. Bisa juga membuat palet sendiri.",
    },
    {
      label: "Ekstensi browser",
      body: "Klik kanan teks terpilih untuk menyimpannya, atau buka jendela di toolbar dan salinan terakhirmu tersimpan. Tugas cepat ada di samping klip.",
    },
    {
      label: "Pengingat dan sinkronisasi",
      body: "Masuk untuk mendapat notifikasi 15 menit sebelum tenggat, bahkan saat aplikasi ditutup. Premium menambah sinkronisasi cloud antar perangkat.",
    },
  ],
  privacyTitle: ["Privat sejak awal", "kamu yang pegang kendali"],
  privacyBody:
    "Tanpa akun, klip dan tugasmu disimpan di browser di perangkatmu dan tidak ada yang dikirim ke server. Sinkronisasi mati sampai kamu menyalakannya, dan kamu bisa mengekspor atau menghapus semuanya kapan saja.",
  privacyLink: "Baca ringkasan privasi",
  chips: [
    ["Akun", "Opsional"],
    ["Iklan", "Mati"],
    ["Pelacak", "Mati"],
    ["Bisa offline", "Nyala"],
    ["Lewati kata sandi dan kunci", "Nyala"],
    ["Sinkronisasi cloud", "Pilihanmu"],
    ["Ekspor cadangan", "Nyala"],
    ["Menjual data", "Tidak pernah"],
  ],
  faqTitle: "Pertanyaan",
  faq: [
    {
      q: "Apakah Clipbored gratis?",
      a: "Ya. Aplikasi gratis dipakai di perangkatmu, tanpa iklan. Premium adalah paket berbayar opsional yang menambah sinkronisasi cloud antar perangkat.",
    },
    {
      q: "Apakah perlu akun?",
      a: "Tidak. Clipboard, riwayat, tugas, dan tema semuanya jalan tanpa akun. Akun hanya diperlukan untuk pengingat yang muncul saat aplikasi ditutup, dan untuk sinkronisasi cloud.",
    },
    {
      q: "Di mana data saya disimpan?",
      a: "Di browser, di perangkatmu. Jika sinkronisasi cloud dinyalakan, klip dan tugas juga disimpan di server kami supaya sampai ke perangkatmu yang lain. Kamu bisa mengekspor cadangan atau menghapus akun di Profil > Data.",
    },
    {
      q: "Apakah semua yang saya salin direkam otomatis?",
      a: "Tidak. Situs web tidak diizinkan memantau clipboard di latar belakang, jadi Clipbored menyimpan yang kamu tempel, ketik, atau bagikan ke dalamnya. Ekstensi browser menambah menu klik kanan “Simpan teks terpilih ke Clipbored” dan menyimpan salinan terakhirmu saat dibuka.",
    },
    {
      q: "Bisa dipakai di perangkat apa saja?",
      a: "Semua perangkat dengan browser modern: Android, iPhone, iPad, Windows, Mac, Linux, dan Chromebook. Aplikasi bisa dipasang dari menu browser.",
    },
    {
      q: "Bahasa apa saja yang tersedia?",
      a: "Indonesia, Inggris, Spanyol, Prancis, dan Mandarin.",
    },
  ],
  closingTitle: "Siap untuk hari yang lebih ringan?",
  storesTitle: "Tersedia juga di",
  footer: { product: "Produk", pages: "Halaman", legal: "Legal", madeBy: "Dirancang dan dibuat oleh", by: "oleh", project: "Proyek PRIONATION.io" },
  links: {
    product: [
      { href: "/", label: "Buka aplikasi" },
      { href: "#features", label: "Fitur" },
      { href: "#faq", label: "Pertanyaan" },
    ],
    pages: [
      { href: "/about?lang=en", label: "English" },
      { href: "/online-clipboard", label: "Online clipboard" },
    ],
    legal: [
      { href: "/privacy", label: "Privasi" },
      { href: "/terms", label: "Ketentuan" },
    ],
  },
  alt: {
    desktop: "Clipbored di desktop: clipboard dengan riwayat di kiri, to-do list di kanan",
    history: "Riwayat clipboard dengan pencarian, pin, tag, dan filter",
    quickAdd: "Tugas ditambahkan dengan mengetik",
    palette: "Palet perintah yang menawarkan menambah tugas atau menyimpan klip",
    phone: "Clipbored di ponsel",
    themes: "Tiga ponsel dengan tema Clipbored yang berbeda",
    extension: "Jendela ekstensi browser Clipbored berisi klip tersimpan",
  },
};

export const onlineClipboardEn: LandingContent = {
  ...aboutEn,
  path: "/online-clipboard",
  metaTitle: "Online clipboard with history: paste, keep and find text in your browser",
  metaDescription:
    "A free online clipboard that keeps a searchable history. Paste text, links and images in your browser, pin and tag them, and find them later. No sign-up, works offline.",
  eyebrow: "free online clipboard",
  h1: "An online clipboard that remembers",
  cta: "Open the clipboard for free",
  ctaNote: "Opens in your browser. Your clips stay on your device.",
  stepsTitle: "Paste now, find it later",
  steps: [
    {
      title: "It keeps a history",
      body: "Most online clipboards hold one piece of text at one address. Clipbored keeps a history, so yesterday’s link is still there after you paste something new. Search it, pin it, tag it.",
    },
    {
      title: "A to-do list next to it",
      body: "Turn what you pasted into a task, or type “send the report Friday 9am” to add one with a deadline.",
    },
    {
      title: "Fast from the keyboard",
      body: "Ctrl or Cmd + K finds a clip, saves a new one or adds a task without touching the mouse.",
    },
  ],
  bentoTitle: "More than a paste box",
  bento: [
    {
      label: "Offline",
      body: "After the first visit the clipboard opens without a connection. Install it from the browser menu and your phone’s share sheet can send text straight into it.",
    },
    aboutEn.bento[1],
    aboutEn.bento[2],
    {
      label: "Other devices",
      body: "Sign in and turn on cloud sync, a Premium feature, to see the same clipboard and history on your phone and your computer.",
    },
  ],
  privacyTitle: ["Private, not public", "with you in control"],
  privacyBody:
    "Your clips are not posted to a shareable address. They are stored in your own browser, a rule skips passwords and keys, and nothing is uploaded unless you turn sync on.",
  faq: [
    {
      q: "Is this online clipboard free?",
      a: "Yes. Using it on one device is free with no ads. Sync between devices is part of the optional Premium plan.",
    },
    {
      q: "Can other people see what I paste?",
      a: "No. Clips are stored in your browser on your device. They are not published to a public link.",
    },
    {
      q: "Can I copy text from my phone to my computer?",
      a: "Yes, with an account and cloud sync turned on, which is a Premium feature. Without it, each device keeps its own clipboard.",
    },
    {
      q: "Does it work without internet?",
      a: "Yes. After the first visit the app opens offline, and your clips are available because they are stored on the device.",
    },
    {
      q: "How many clips does it keep?",
      a: "The history keeps your 50 most recent clips, plus every clip you pinned or tagged. You can also set clips to expire after a day, a week or a month.",
    },
  ],
  closingTitle: "Paste something. It will be there tomorrow.",
  links: {
    ...aboutEn.links,
    pages: [
      { href: "/about", label: "About Clipbored" },
      { href: "/id?lang=id", label: "Bahasa Indonesia" },
    ],
  },
};
