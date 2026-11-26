"use client";

import type React from "react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import type { User, Session } from "@supabase/supabase-js";
import { useToast } from "@/components/ui/use-toast";
import { supabase, isSupabaseConfigured } from "@/utils/supabase/client";
import { cloudUtils, clearAppData, localUtils } from "@/utils/storage-utils";
import { isAdminEmail } from "@/lib/admin";

// Define the shape of the authentication context
type AuthContextType = {
  thisUser: User | null;
  session: Session | null;
  isLoading: boolean;
  /** Cloud mirror is active (premium AND sync switched on) */
  isCloud: boolean;
  /** Premium entitlement, granted by an admin after payment */
  hasPremium: boolean;
  /** Main admin (checked again server-side by RLS/RPCs) */
  isAdmin: boolean;
  /** Re-read the profile row (after an admin decision, a request, ...) */
  refreshProfile: () => Promise<void>;
  /** true once the first session lookup (and cached premium state) is settled */
  authResolved: boolean;
  /** Turn the cloud mirror on/off for this account (premium only). */
  setCloudEnabled: (enabled: boolean) => void;
  signOut: () => Promise<void>;
  /** Optional same-origin path to return to after sign-in, e.g. "/admin". */
  signInWithGoogle: (returnPath?: string) => Promise<void>;
};

// Create the AuthContext with undefined as default
export const AuthContext = createContext<AuthContextType | undefined>(
  undefined,
);

/**
 * When a different account signs in on a device that still holds another cloud
 * user's mirrored data, wipe that mirror so it is never uploaded to the new
 * account. Anonymous/local-only data is adopted by the new account.
 */
function adoptAccount(uid: string) {
  const owner = localUtils.get("dataOwner");
  const cloudOwner = localUtils.get("cloudEnabledFor");
  if (owner && owner !== uid && cloudOwner === owner) {
    clearAppData();
    localUtils.set("dataOwner", uid);
    location.reload();
    return;
  }
  localUtils.set("dataOwner", uid);
}

// AuthProvider component to wrap the app with authentication logic
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [thisUser, setThisUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  // Premium state is cached so a premium user is in cloud mode from the first
  // render, even offline, instead of editing "local only" until the profile loads.
  const [isCloud, setIsCloud] = useState(false);
  const [hasPremium, setHasPremium] = useState(false);
  const [authResolved, setAuthResolved] = useState(false);

  const client = supabase;
  const { toast } = useToast();

  // Effect to handle authentication state and session initialization
  useEffect(() => {
    if (!isSupabaseConfigured) {
      console.warn(
        "Supabase is not configured. Auth features will be disabled.",
      );
      setIsLoading(false);
      return;
    }

    const getSession = async () => {
      setIsLoading(true);
      try {
        const {
          data: { session },
          error,
        } = await client.auth.getSession();
        if (error) throw error;

        setSession(session);
        setThisUser(session?.user ?? null);
        if (session?.user) {
          adoptAccount(session.user.id);
          setIsCloud(localUtils.get("cloudEnabledFor") === session.user.id);
          setHasPremium(localUtils.get("premiumFor") === session.user.id);
        }
      } catch (error) {
        console.error("Error getting session:", error);
      } finally {
        setIsLoading(false);
        setAuthResolved(true);
      }
    };

    getSession();

    // Listen to auth state changes
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, session) => {
      setSession(session);
      setThisUser(session?.user ?? null);
      if (event === "SIGNED_OUT") {
        setIsCloud(false);
        setHasPremium(false);
      }
    });

    // Clean up subscription on unmount
    return () => {
      subscription.unsubscribe();
    };
  }, [client]);

  // Premium entitlement lives in users.has_premium (admin-granted). A failed
  // lookup keeps the cached value so a premium user is not downgraded offline.
  const refreshProfile = useCallback(async () => {
    if (!thisUser) return;
    const { data, error } = await cloudUtils.tryGet("userProfile", thisUser.id);
    if (error || !data) return;
    const row = data[0];
    const premium = !!row?.hasPremium;
    const cloud = premium && row?.storageType !== "localStorage";
    setHasPremium(premium);
    setIsCloud(cloud);
    localUtils.set("premiumFor", premium ? thisUser.id : null);
    localUtils.set("cloudEnabledFor", cloud ? thisUser.id : null);
  }, [thisUser]);

  useEffect(() => {
    if (session && thisUser) void refreshProfile();
  }, [session, thisUser, refreshProfile]);

  // Tell the user once if background sync keeps failing; it retries by itself.
  useEffect(() => {
    let warned = false;
    return cloudUtils.subscribeStatus(({ failing, pending }) => {
      if (failing && pending && !warned) {
        warned = true;
        toast({
          title: "Sync paused",
          description:
            "Changes are saved on this device and will sync when the connection is back.",
        });
      }
      if (!failing) warned = false;
    });
  }, [toast]);

  const setCloudEnabled = (enabled: boolean) => {
    if (!thisUser || (enabled && !hasPremium)) return;
    setIsCloud(enabled);
    localUtils.set("cloudEnabledFor", enabled ? thisUser.id : null);
    // storage_type is a user-writable preference; has_premium is not
    void cloudUtils.set(
      "userProfile",
      { uid: thisUser.id, storageType: enabled ? "cloud" : "localStorage" },
      thisUser.id,
    );
  };

  // Sign out user
  const signOut = async () => {
    if (!isSupabaseConfigured) {
      toast({
        title: "Auth Error",
        description:
          "Authentication is not configured. Please check your environment variables.",
        variant: "destructive",
      });
      return;
    }

    try {
      // Push pending edits first; only wipe the device copy when the cloud has it.
      if (isCloud) {
        await cloudUtils.flush();
        if (cloudUtils.getSyncStatus().pending === 0) {
          const { error } = await client.auth.signOut();
          if (error) throw error;
          clearAppData();
          location.reload();
          return;
        }
        toast({
          title: "Unsynced changes",
          description:
            "Some changes have not reached the cloud yet. Your data stays on this device.",
        });
      }
      const { error } = await client.auth.signOut();
      if (error) throw error;
      location.reload(); // Refresh the app after sign-out
    } catch (error: any) {
      throw error;
    }
  };

  // Sign in with Google using popup (not redirect)
  const signInWithGoogle = async (returnPath?: unknown) => {
    if (!isSupabaseConfigured) {
      toast({
        title: "Auth Error",
        description:
          "Authentication is not configured. Please check your environment variables.",
        variant: "destructive",
      });
      return;
    }

    try {
      const { error } = await client.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo:
            typeof returnPath === "string" &&
            returnPath.startsWith("/") &&
            !returnPath.startsWith("//")
              ? `${window.location.origin}${returnPath}`
              : window.location.origin,
        },
      });

      if (error) throw error;
    } catch (error: any) {
      throw error;
    }
  };

  // Provide the auth context to children
  return (
    <AuthContext.Provider
      value={{
        thisUser,
        session,
        isLoading,
        isCloud,
        hasPremium,
        isAdmin: isAdminEmail(thisUser?.email) && !!thisUser?.email_confirmed_at,
        refreshProfile,
        authResolved,
        setCloudEnabled,
        signOut,
        signInWithGoogle,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook to access AuthContext
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
