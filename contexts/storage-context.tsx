"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
  useMemo,
  ReactNode,
} from "react";
import { useToast } from "@/components/ui/use-toast";
import {
  APP_KEYS,
  STORAGE_ERROR_EVENT,
  clearAppData,
  legacyCookies,
  localUtils,
} from "@/utils/storage-utils";

// Data always lives in localStorage on this device. "cloud" is a mirror that
// the auth layer switches on for premium users; it never replaces local data.
export type StorageType = "localStorage";

interface StorageContextType {
  storageType: StorageType;
  getItem: (key: string) => Promise<any>;
  setItem: (key: string, value: any) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
  clearAll: () => Promise<void>;
  isStorageReady: boolean;
}

const StorageContext = createContext<StorageContextType | undefined>(undefined);

/**
 * One-time migration from the old cookie store. Copies every known key that is
 * not yet in localStorage, then deletes the cookies and the old preference
 * flags (including the 3-day expiry).
 */
const migrateLegacyCookies = () => {
  try {
    for (const key of APP_KEYS) {
      const fromCookie = legacyCookies.read(key);
      if (fromCookie !== null && localUtils.get(key) === null) {
        localUtils.set(key, fromCookie);
      }
      legacyCookies.remove(key);
    }
    legacyCookies.remove("dataStorageExpires");
    localUtils.remove("dataStorageExpires");
    localUtils.remove("dataStoragePreference");
    localUtils.remove("uid");
    sessionStorage.removeItem("hasReloadedForStorage");
  } catch (error) {
    console.error("Legacy cookie migration failed:", error);
  }
};

export const StorageProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const { toast } = useToast();
  const [isStorageReady, setIsStorageReady] = useState(false);
  const lastErrorToast = useRef(0);

  // Ready as soon as the browser is available: no auth or uid dependency.
  useEffect(() => {
    migrateLegacyCookies();
    setIsStorageReady(true);
  }, []);

  // Tell the user when the browser refuses a write (quota, private mode).
  useEffect(() => {
    const onError = () => {
      const now = Date.now();
      if (now - lastErrorToast.current < 10000) return;
      lastErrorToast.current = now;
      toast({
        title: "Could not save",
        description:
          "Browser storage is full or unavailable. Export your data from Profile > Data to keep a copy.",
        variant: "destructive",
      });
    };
    window.addEventListener(STORAGE_ERROR_EVENT, onError);
    return () => window.removeEventListener(STORAGE_ERROR_EVENT, onError);
  }, [toast]);

  const getItem = useCallback(async (key: string) => localUtils.get(key), []);

  const setItem = useCallback(async (key: string, value: any) => {
    localUtils.set(key, value);
  }, []);

  const removeItem = useCallback(async (key: string) => {
    localUtils.remove(key);
  }, []);

  // Clear only the app's own keys. The auth session is never touched.
  const clearAll = useCallback(async () => {
    clearAppData({ keepMeta: true });
    toast({
      title: "Data Reset",
      description: "All data has been cleared and reset to defaults.",
    });
  }, [toast]);

  const contextValue = useMemo(
    (): StorageContextType => ({
      storageType: "localStorage",
      getItem,
      setItem,
      removeItem,
      clearAll,
      isStorageReady,
    }),
    [getItem, setItem, removeItem, clearAll, isStorageReady],
  );

  return (
    <StorageContext.Provider value={contextValue}>
      {children}
    </StorageContext.Provider>
  );
};

export const useStorage = (): StorageContextType => {
  const ctx = useContext(StorageContext);
  if (!ctx) throw new Error("useStorage must be used within a StorageProvider");
  return ctx;
};
