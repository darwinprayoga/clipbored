import Link from "next/link";

export const metadata = { title: "Privacy - Clipbored" };

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-6 space-y-3 sm:py-10 sm:space-y-4 text-sm leading-relaxed">
      <Link href="/" className="underline">
        &larr; Back to Clipbored
      </Link>
      <h1 className="text-xl font-semibold sm:text-2xl">Privacy</h1>
      <p>Last updated: December 2026. This is a plain-English summary of what Clipbored does with your data.</p>

      <h2 className="text-base font-medium pt-2 sm:text-lg">Without an account</h2>
      <p>
        Your clipboard text, history, todos and settings are stored in your browser on this
        device only. Nothing is sent to our servers.
      </p>

      <h2 className="text-base font-medium pt-2 sm:text-lg">With an account</h2>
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

      <h2 className="text-base font-medium pt-2 sm:text-lg">Your controls</h2>
      <p>
        In Profile &gt; Data you can export a backup, delete your cloud data, or delete your
        account, which removes your account and everything stored for it on the server.
      </p>

      <h2 id="delete-account" className="text-base font-medium pt-2 sm:text-lg">
        Delete your Clipbored account and data
      </h2>
      <p>
        To delete your Clipbored account (app by PRIONATION.io): open Clipbored, sign in, go to
        Profile &gt; Data and choose Delete account. This removes your account and everything
        stored for it on our server. Data kept only in your browser is removed by resetting
        the app in Profile &gt; Data, or by clearing the site data in your browser.
      </p>
      <p>
        If you cannot sign in, email{" "}
        <a className="underline" href="mailto:consult@prionation.io?subject=Delete%20my%20Clipbored%20account">
          consult@prionation.io
        </a>{" "}
        from the address of your account and we will delete it within 30 days.
      </p>

      <h2 className="text-base font-medium pt-2 sm:text-lg">Browser extension</h2>
      <p>
        The Clipbored browser extension stores the clips and tasks you save in the browser
        where it is installed. It does not collect or send any data. Text leaves the
        extension only when you press &ldquo;Send to the Clipbored app&rdquo;, which opens
        this website with that text.
      </p>

      <h2 className="text-base font-medium pt-2 sm:text-lg">What we do not do</h2>
      <p>We do not sell your data and we do not show ads.</p>
    </main>
  );
}
