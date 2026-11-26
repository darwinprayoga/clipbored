import Link from "next/link";

export const metadata = { title: "Terms - Clipbored" };

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10 space-y-4 text-sm leading-relaxed">
      <Link href="/" className="underline">
        &larr; Back to Clipbored
      </Link>
      <h1 className="text-2xl font-semibold">Terms</h1>
      <p>Last updated: November 2026. By using Clipbored you agree to these terms.</p>

      <h2 className="text-lg font-medium pt-2">The service</h2>
      <p>
        Clipbored is a clipboard and to-do app. It is provided as is, without warranties, and
        is currently in beta, so features may change and bugs are possible. Cloud sync is
        free during the beta and may become paid later; we will tell you before that happens.
      </p>

      <h2 className="text-lg font-medium pt-2">Your content</h2>
      <p>
        You own what you put into the app. You are responsible for it and must not use the
        service for anything unlawful or abusive.
      </p>

      <h2 className="text-lg font-medium pt-2">Backups</h2>
      <p>
        Data stored only on your device can be lost if you clear your browser. Use the export
        feature in Profile &gt; Data to keep a backup.
      </p>

      <h2 className="text-lg font-medium pt-2">Accounts</h2>
      <p>
        You can delete your account at any time from Profile &gt; Data. We may suspend
        accounts that abuse the service.
      </p>

      <p>
        See also the <Link href="/privacy" className="underline">Privacy</Link> page.
      </p>
    </main>
  );
}
