"use client";

import { useCommand } from "@/lib/commands";

import { useState, useEffect, useCallback, useRef } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { LogOut, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useLanguage } from "@/contexts/language-context";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import { useStorage } from "@/contexts/storage-context";
import { ProfileTab, isUsernameAvailable } from "./profile-tab";
import { DataStorageTab } from "./data-storage-tab";
import { ResetDataDialog } from "./reset-data-dialog";
import type { User } from "./types";
import { useAuth } from "@/contexts/auth-context";
import { cloudUtils, localUtils, clearAppData } from "@/utils/storage-utils";
import { exportData, importData, requestReload } from "@/utils/export-utils";
import { supabase } from "@/utils/supabase/client";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useActivity } from "@/contexts/activity-context";

const DEFAULT_USER: User = {
  username: "",
  uid: "",
  email: "",
  image: "",
};

export function ProfileDrawer() {
  const [user, setUser] = useState<User>(DEFAULT_USER);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("profile");
  useCommand("open:profile", () => setIsDrawerOpen(true));
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [signOutDialogOpen, setSignOutDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [usernameError, setUsernameError] = useState<string | null>(null);

  const { toast } = useToast();
  const { t } = useLanguage();
  const { getItem, clearAll, isStorageReady } = useStorage();
  const { recordActivity, getLastActivity } = useActivity();
  const initializedRef = useRef(false);
  const {
    thisUser,
    signOut,
    signInWithGoogle,
    setCloudEnabled,
    isCloud,
    isAdmin,
    hasPremium,
    authResolved,
  } = useAuth();
  const premiumSeenRef = useRef<{ resolved: boolean; value: boolean } | null>(null);

  // Load the profile (the drawer itself always starts closed).
  useEffect(() => {
    const load = async () => {
      try {
        if (thisUser) {
          const userProfile = await cloudUtils.get("userProfile", thisUser.id);
          const value = userProfile?.[0]?.datas;
          if (value !== undefined) setUser(value ?? DEFAULT_USER);
        } else if (isStorageReady) {
          const value = await getItem("datas");
          if (value !== undefined && value !== null) setUser(value);
        }
      } catch (error) {
        console.error("Failed to load profile:", error);
      }
    };
    load();
  }, [isStorageReady, getItem, thisUser]);

  // Restore user context on mount
  useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true;
      const lastTabSelected = getLastActivity("tab_selected");

      if (lastTabSelected && lastTabSelected.details?.tabId) {
        const tabId = lastTabSelected.details.tabId;
        if (tabId === "profile" || tabId === "data") {
          setActiveTab(tabId);
        }
      }
    }
  }, [getLastActivity]);

  /** Queue, flush and verify a cloud write. Returns true when nothing is pending. */
  const writeAndVerify = async (
    payload: Record<string, any>,
    uid: string,
  ): Promise<boolean> => {
    await cloudUtils.set("userProfile", payload, uid);
    await cloudUtils.flush();
    return cloudUtils.getSyncStatus().pending === 0;
  };

  const handleSubmit = async () => {
    const value = user.username.trim();
    const usernameRegex = /^[a-zA-Z0-9._]{3,30}$/;

    if (!value) {
      setUsernameError(t("usernameRequired"));
      return;
    }
    if (!usernameRegex.test(value)) {
      setUsernameError(t("usernameInvalid"));
      return;
    }
    if (!thisUser || usernameError) return;

    setSaving(true);
    try {
      if (!(await isUsernameAvailable(value, thisUser.id))) {
        setUsernameError(t("usernameAlreadyTaken"));
        return;
      }
      const ok = await writeAndVerify(
        { uid: thisUser.id, username: value, datas: { ...user, username: value } },
        thisUser.id,
      );
      if (ok) {
        setUser((prev) => ({ ...prev, username: value }));
        toast({ title: t("saveSuccess") });
      } else {
        toast({
          title: t("saveFailed"),
          description: t("saveFailedDesc"),
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Failed to save profile:", error);
      toast({
        title: t("saveFailed"),
        description: t("saveFailedDesc"),
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const updateProfile = useCallback(
    (field: keyof User, value: string) => {
      setUser((prev) => ({ ...prev, [field]: value }));
    },
    [],
  );

  const handleLogout = async () => {
    setSignOutDialogOpen(false);
    try {
      await signOut();
      setUser(DEFAULT_USER);
      setIsDrawerOpen(false);
    } catch (error) {
      console.error("Sign out failed:", error);
      toast({
        title: t("error"),
        description: t("somethingWentWrong"),
        variant: "destructive",
      });
    }
  };

  const storageValue = hasPremium && isCloud ? "cloud" : "localStorage";

  // One-time success toast when an admin approves the request.
  useEffect(() => {
    const prev = premiumSeenRef.current;
    premiumSeenRef.current = { resolved: authResolved, value: hasPremium };
    if (!thisUser || !prev || !prev.resolved || prev.value || !hasPremium) return;
    const key = `premiumWelcomeFor:${thisUser.id}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, "1");
    } catch {}
    toast({
      title: t("premiumWelcomeTitle"),
      description: t("premiumWelcomeDesc"),
    });
  }, [hasPremium, authResolved, thisUser, toast, t]);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    recordActivity("tab_selected", { tabId: tab });
  };

  const handleResetData = async () => {
    try {
      exportData(); // automatic backup before anything is removed
    } catch (error) {
      console.error("Backup before reset failed:", error);
    }
    await clearAll(); // app keys only; the auth session is never removed
    setResetDialogOpen(false);
    toast({
      title: t("dataResetComplete"),
      description: t("dataResetCompleteDesc"),
    });
    setTimeout(() => location.reload(), 500);
  };

  const handleImport = async (file: File, mode: "merge" | "replace") => {
    try {
      await importData(file, mode);
      toast({ title: t("importDone") });
      requestReload();
    } catch (error: any) {
      toast({
        title: t("importFailed"),
        description: error?.message,
        variant: "destructive",
      });
    }
  };

  const handleExport = () => {
    exportData();
    toast({ title: t("exportDone") });
  };

  const handleDeleteCloudData = async () => {
    if (!thisUser) return;
    try {
      for (const key of [
        "todos",
        "clipboardHistory",
        "customThemes",
        "userFavorites",
        "settings",
      ] as const) {
        await cloudUtils.removeAll(key, thisUser.id);
      }
      await cloudUtils.flush();
      if (cloudUtils.getSyncStatus().pending !== 0) throw new Error("pending");
      // Keep this device's copy and stop mirroring, otherwise the next sync
      // would either re-upload it or treat it as deleted elsewhere.
      localUtils.remove("cloudSynced");
      setCloudEnabled(false);
      await cloudUtils.flush();
      toast({ title: t("deleteCloudDone") });
    } catch (error) {
      console.error("Failed to delete cloud data:", error);
      toast({
        title: t("error"),
        description: t("somethingWentWrong"),
        variant: "destructive",
      });
    }
  };

  const handleDeleteAccount = async () => {
    try {
      const { error } = await supabase.rpc("delete_my_account");
      if (error) throw error;
      clearAppData();
      await supabase.auth.signOut({ scope: "local" });
      location.reload();
    } catch (error) {
      console.error("Failed to delete account:", error);
      toast({
        title: t("deleteAccountFailed"),
        description: t("somethingWentWrong"),
        variant: "destructive",
      });
    }
  };

  return (
    <Drawer open={isDrawerOpen} onOpenChange={setIsDrawerOpen}>
      <DrawerTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 rounded-full sm:h-10 sm:w-10"
          aria-label={t("profile")}
          data-testid="profile-trigger"
        >
          <Avatar>
            {user.uid ? (
              <>
                <AvatarImage src={user.image} />
                <AvatarFallback className="bg-primary text-white">
                  {user.username
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </AvatarFallback>
              </>
            ) : (
              <AvatarFallback className="bg-muted text-muted-foreground">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </AvatarFallback>
            )}
          </Avatar>
        </Button>
      </DrawerTrigger>

      <DrawerContent>
        <div className="mx-auto w-full max-w-sm">
          <DrawerHeader>
            <DrawerTitle>
              {user.uid ? t("yourProfile") : t("signIn")}
            </DrawerTitle>
            <DrawerDescription>
              {user.uid ? t("updateProfile") : t("signInDesc")}
            </DrawerDescription>
          </DrawerHeader>

          <Tabs
            value={activeTab}
            onValueChange={handleTabChange}
            className="px-3 sm:px-4"
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="profile">{t("profile")}</TabsTrigger>
              <TabsTrigger value="data">{t("dataStorage")}</TabsTrigger>
            </TabsList>

            <TabsContent value="profile" className="mt-4">
              <ProfileTab
                user={user}
                updateProfile={updateProfile}
                handleGoogleLogin={signInWithGoogle}
                usernameError={usernameError}
                setUsernameError={setUsernameError}
              />
            </TabsContent>

            <TabsContent value="data" className="mt-4">
              <DataStorageTab
                storageType={storageValue}
                openResetDialog={() => setResetDialogOpen(true)}
                isLoggedIn={!!user.uid}
                onExport={handleExport}
                onImport={handleImport}
                onDeleteCloudData={handleDeleteCloudData}
                onDeleteAccount={handleDeleteAccount}
              />
            </TabsContent>
          </Tabs>

          <DrawerFooter>
            {user.uid && activeTab === "profile" ? (
              <>
                {isAdmin && (
                  <Button variant="outline" asChild className="gap-2">
                    <Link href="/admin" data-testid="admin-link">
                      <ShieldCheck className="h-4 w-4" />
                      {t("adminDashboard")}
                    </Link>
                  </Button>
                )}
                <Button
                  disabled={usernameError != null || saving}
                  onClick={handleSubmit}
                  type="submit"
                >
                  {t("saveChanges")}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setSignOutDialogOpen(true)}
                  className="gap-2"
                >
                  <LogOut className="h-4 w-4" />
                  {t("signOut")}
                </Button>
              </>
            ) : (
              <DrawerClose asChild>
                <Button variant="outline">{t("cancel")}</Button>
              </DrawerClose>
            )}
          </DrawerFooter>
        </div>
      </DrawerContent>

      <ResetDataDialog
        open={resetDialogOpen}
        onOpenChange={setResetDialogOpen}
        onReset={handleResetData}
      />

      <AlertDialog open={signOutDialogOpen} onOpenChange={setSignOutDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("signOutConfirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("signOutConfirmDesc")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={handleLogout}>{t("signOut")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Drawer>
  );
}
