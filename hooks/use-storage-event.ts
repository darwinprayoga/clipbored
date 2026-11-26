import { useEffect, useRef } from "react";
import { localUtils } from "@/utils/storage-utils";

/**
 * Re-read a localStorage key when another tab (or the installed PWA) changes it.
 */
export function useStorageEvent(key: string, onChange: (value: any) => void) {
  const handler = useRef(onChange);
  handler.current = onChange;

  useEffect(() => {
    const listener = (e: StorageEvent) => {
      if (e.key === key) handler.current(localUtils.get(key));
    };
    window.addEventListener("storage", listener);
    return () => window.removeEventListener("storage", listener);
  }, [key]);
}
