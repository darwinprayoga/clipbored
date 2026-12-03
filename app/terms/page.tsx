import Link from "next/link";

export const metadata = { title: "Terms - Clipbored" };

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-6 space-y-3 sm:py-10 sm:space-y-4 text-sm leading-relaxed">
      <Link href="/" className="underline">
        &larr; Back to Clipbored
      </Link>
      <h1 className="text-xl font-semibold sm:text-2xl">Terms</h1>
      <p>Last updated: December 2026. By using Clipbored you agree to these terms.</p>

      <h2 className="text-base font-medium pt-2 sm:text-lg">The service</h2>
      <p>
        Clipbored is a clipboard and to-do app made by PRIONATION.io. It is provided as is,
        without warranties; features may change over time. The app is free to use on your
        device. Cloud sync is part of Premium, a paid plan.
      </p>

      <h2 className="text-base font-medium pt-2 sm:text-lg">Your content</h2>
      <p>
        You own what you put into the app. You are responsible for it and must not use the
        service for anything unlawful or abusive.
      </p>

      <h2 className="text-base font-medium pt-2 sm:text-lg">Backups</h2>
      <p>
        Data stored only on your device can be lost if you clear your browser. Use the export
        feature in Profile &gt; Data to keep a backup.
      </p>

      <h2 className="text-base font-medium pt-2 sm:text-lg">Accounts</h2>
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
