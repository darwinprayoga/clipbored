import Link from "next/link";

export const metadata = { title: "Privacy - Clipbored" };

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10 space-y-4 text-sm leading-relaxed">
      <Link href="/" className="underline">
        &larr; Back to Clipbored
      </Link>
      <h1 className="text-2xl font-semibold">Privacy</h1>
      <p>Last updated: December 2026. This is a plain-English summary of what Clipbored does with your data.</p>

      <h2 className="text-lg font-medium pt-2">Without an account</h2>
      <p>
        Your clipboard text, history, todos and settings are stored in your browser on this
        device only. Nothing is sent to our servers.
      </p>

      <h2 className="text-lg font-medium pt-2">With an account</h2>
      <p>
        If you sign in with Google, we receive your email address, name and profile picture
        from Google and store them with your account, together with the username you choose.
        Only you can read this information.
      </p>
      <p>
        If you turn on cloud sync, your clipboard text, clipboard history, todos, themes and
        settings are also stored on our server (hosted on Supabase) so they can sync between
        your devices. Clipboard content is not encrypted end-to-end, so do not store secrets
        such as passwords in a synced clipboard.
      </p>

      <p>
        If you turn on task reminders while signed in, we store this device&apos;s push
        address and, for each open task with a deadline, its name and reminder time, so the
        reminder can reach you when the app is closed. Turning reminders off removes them.
        The notification is delivered by your browser&apos;s push service (for example
        Google, Apple or Mozilla).
      </p>

      <h2 className="text-lg font-medium pt-2">Your controls</h2>
      <p>
        In Profile &gt; Data you can export a backup, delete your cloud data, or delete your
        account, which removes your account and everything stored for it on the server.
      </p>

      <h2 className="text-lg font-medium pt-2">What we do not do</h2>
      <p>We do not sell your data and we do not show ads.</p>
    </main>
  );
}
