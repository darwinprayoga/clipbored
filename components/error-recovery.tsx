"use client";

import { useState } from "react";
import { APP_KEYS, clearAppData, localUtils } from "@/utils/storage-utils";

interface ErrorRecoveryProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Shared recovery UI for error.tsx and global-error.tsx. Deliberately
 * dependency-free (no providers, no translations) because it renders when the
 * rest of the app could not.
 */
export function ErrorRecovery({ error, reset }: ErrorRecoveryProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const exportData = () => {
    const data: Record<string, unknown> = {};
    for (const key of APP_KEYS) {
      if (key === "cloudOutbox" || key === "cloudSynced") continue;
      const value = localUtils.get(key);
      if (value !== null) data[key] = value;
    }
    const blob = new Blob(
      [JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), data }, null, 2)],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `clipbored-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const resetData = () => {
    clearAppData();
    location.reload();
  };

  const issue = encodeURIComponent(
    `Error: ${error.message}\nDigest: ${error.digest ?? "N/A"}`,
  );

  return (
    <div className="p-6 text-center max-w-md mx-auto">
      <h2 className="text-2xl font-bold text-red-600 mb-2">Something went wrong</h2>
      <p className="mb-4 text-sm opacity-80">
        Your data is still stored on this device. Try again first; if it keeps
        failing, download a backup before resetting.
      </p>

      <div className="flex justify-center gap-3 flex-wrap mb-4">
        <button onClick={reset} className="px-4 py-2 bg-blue-600 text-white rounded">
          Try again
        </button>
        <button onClick={() => location.reload()} className="px-4 py-2 border rounded">
          Reload
        </button>
        <button onClick={exportData} className="px-4 py-2 border rounded">
          Download my data
        </button>
      </div>

      <div className="mb-4">
        {confirmReset ? (
          <div className="flex justify-center gap-2 items-center text-sm">
            <span>Erase all local data?</span>
            <button onClick={resetData} className="px-3 py-1 bg-red-600 text-white rounded">
              Yes, reset
            </button>
            <button onClick={() => setConfirmReset(false)} className="px-3 py-1 border rounded">
              No
            </button>
          </div>
        ) : (
          <button
            onClick={() => setConfirmReset(true)}
            className="text-sm underline opacity-70"
          >
            Reset local data
          </button>
        )}
      </div>

      <div className="flex justify-center gap-3 flex-wrap text-sm">
        <a
          href="https://discord.com/invite/nRzwh5vQTf"
          target="_blank"
          rel="noopener noreferrer"
          className="underline"
        >
          Report via Discord
        </a>
        <a
          href={`https://api.whatsapp.com/send?phone=628978600340&text=${issue}`}
          target="_blank"
          rel="noopener noreferrer"
          className="underline"
        >
          Report via WhatsApp
        </a>
      </div>
    </div>
  );
}
