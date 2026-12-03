"use client";

import type React from "react";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Image from "next/image";
import { useLanguage } from "@/contexts/language-context";
import type { ProfileTabProps } from "./types";
import { supabase } from "@/utils/supabase/client";
import { useAuth } from "@/contexts/auth-context";
import { PremiumSection } from "@/components/premium/premium-section";

export const sanitizedUsername = (e: string) => {
  // 1. Force lowercase
  // 2. Remove spaces
  // 3. Allow only a-z, 0-9, dot, underscore
  const sanitizedValue = e
    .toLowerCase()
    .replace(/\s+/g, "") // remove spaces
    .replace(/[^a-z0-9._]/g, ""); // remove disallowed characters

  return sanitizedValue;
};

/** True when no other user has this username. Uses the rpc, falls back to a query. */
export async function isUsernameAvailable(
  name: string,
  uid?: string,
): Promise<boolean> {
  const { data, error } = await supabase.rpc("username_available", { name });
  if (!error && typeof data === "boolean") return data;
  const res = await supabase.from("users").select("uid").eq("username", name);
  if (res.error) throw res.error;
  return !res.data?.some((row: any) => row.uid !== uid);
}

export function ProfileTab({
  user,
  updateProfile,
  handleGoogleLogin,
  usernameError,
  setUsernameError,
}: ProfileTabProps) {
  const { t } = useLanguage();
  const [username, setUsername] = useState(user.username);
  const { thisUser, hasPremium } = useAuth();

  // Username validation
  const validateUsername = (value: string) => {
    const usernameRegex = /^[a-zA-Z0-9._]{3,30}$/;

    if (!value.trim()) {
      setUsernameError(t("usernameRequired"));
      return false;
    }

    if (!usernameRegex.test(value)) {
      setUsernameError(t("usernameInvalid"));
      return false;
    }

    setUsernameError(null);
    return true;
  };

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestRef = useRef(0);

  const checkUsernameAvailability = (value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!validateUsername(value)) return;

    const requestId = ++requestRef.current;
    debounceRef.current = setTimeout(async () => {
      try {
        const available = await isUsernameAvailable(value, thisUser?.id);
        if (requestId !== requestRef.current) return; // stale
        setUsernameError(available ? null : t("usernameAlreadyTaken"));
      } catch (error) {
        if (requestId !== requestRef.current) return;
        console.error("Error checking username availability:", error);
        setUsernameError(t("usernameCheckFailed"));
      }
    }, 300);
  };

  useEffect(
    () => () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    },
    [],
  );

  const handleUsernameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = sanitizedUsername(e.target.value);
    setUsername(value);
    checkUsernameAvailability(value);
  };

  const handleUsernameBlur = () => {
    if (validateUsername(username)) {
      updateProfile("username", username);
    }
  };

  // Update local state when user prop changes\
  useEffect(() => {
    setUsername(user.username);
    checkUsernameAvailability(user.username);
  }, [user.username]);

  return (
    <>
      {user.uid ? (
        <div className="pb-0">
          <div className="flex justify-center mb-3 sm:mb-6">
            <Avatar className="h-14 w-14 sm:h-20 sm:w-20">
              <AvatarImage src={user.image} />
              <AvatarFallback className="text-lg bg-primary text-white sm:text-2xl">
                {user.username
                  .split(" ")
                  .map((n) => n[0])
                  .join("")}
              </AvatarFallback>
            </Avatar>
          </div>

          <div className="grid gap-3 py-2 sm:gap-4 sm:py-4">
            <div className="grid gap-2">
              <Label htmlFor="username" className="flex items-center gap-1">
                {t("username")}
                {usernameError && (
                  <span className="text-xs text-red-500 ml-1">*</span>
                )}
              </Label>
              <Input
                id="username"
                value={username}
                onChange={handleUsernameChange}
                onBlur={handleUsernameBlur}
                placeholder={t("yourUsername")}
                className={
                  usernameError
                    ? "border-red-500 focus-visible:ring-red-500"
                    : ""
                }
              />
              {usernameError && (
                <p className="text-xs text-red-500 mt-1">{usernameError}</p>
              )}
              <p className="text-xs text-muted-foreground">
                {t("usernameHint")}
              </p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">{t("email")}</Label>
              <Input
                id="email"
                value={user.email}
                placeholder={t("yourEmail")}
                type="email"
                disabled
              />
            </div>
            {hasPremium ? (
              <div className="mt-2">
                <h4 className="text-sm font-medium">{t("premiumStatus")}</h4>
                <p className="text-xs text-muted-foreground">
                  {t("activeSubscription")}
                </p>
              </div>
            ) : (
              <div className="mt-2">
                <PremiumSection />
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center">
          <Button
            onClick={handleGoogleLogin}
            className="w-full mb-4 flex items-center gap-2 justify-center"
          >
            <Image src="/google.svg" alt="Google" width={18} height={18} />
            {t("continueWith")}
          </Button>
          <p className="text-sm text-muted-foreground text-center mt-4">
            {t("termsAgreePrefix")}{" "}
            <Link href="/terms" className="underline">
              {t("termsLink")}
            </Link>{" "}
            {t("andWord")}{" "}
            <Link href="/privacy" className="underline">
              {t("privacyLink")}
            </Link>
          </p>
        </div>
      )}
    </>
  );
}
