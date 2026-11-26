"use client";

import { useEffect } from "react";
import { supabase } from "@/utils/supabase/client";
import { sanitizedUsername } from "@/components/profile/profile-tab";
import { useToast } from "@/components/ui/use-toast";
import { useLanguage } from "@/contexts/language-context";

const RELOAD_FLAG = "autoRegisterReloaded";

export function AutoRegister() {
  const { toast } = useToast();
  const { t } = useLanguage();

  useEffect(() => {
    const generateUniqueUsername = async (base: string, userId: string) => {
      let baseUsername = sanitizedUsername(base);
      let username = baseUsername;
      let suffix = 1;

      if (baseUsername.length < 3) baseUsername = `${baseUsername}user`;
      baseUsername = baseUsername.slice(0, 24);
      username = baseUsername;

      for (let attempt = 0; attempt < 50; attempt++) {
        let isTaken = false;
        const { data: available, error: rpcError } = await supabase.rpc(
          "username_available",
          { name: username },
        );
        if (!rpcError && typeof available === "boolean") {
          isTaken = !available;
        } else {
          // Fallback when the rpc has not been deployed yet.
          const { data } = await supabase
            .from("users")
            .select("uid")
            .eq("username", username);
          isTaken = !!data?.some((user: any) => user.uid !== userId);
        }
        if (!isTaken) break;
        username = `${baseUsername}${suffix}`;
        suffix++;
      }

      return username;
    };

    const registerUserIfNeeded = async (user: any): Promise<void> => {
      if (!user?.id) return;
      const { data: existingUser, error: selectError } = await supabase
        .from("users")
        .select("uid")
        .eq("uid", user.id)
        .single();

      if (selectError && selectError.code !== "PGRST116") {
        console.error("Error checking existing user:", selectError.message);
        return;
      }

      if (!existingUser) {
        const uid = user.id;
        const email = user.email ?? "unknown@example.com";
        const rawName = user.user_metadata?.full_name ?? email.split("@")[0];
        const image = user.user_metadata?.avatar_url ?? "";

        const username = await generateUniqueUsername(rawName, uid);

        const { error: insertUserError } = await supabase.from("users").upsert({
          uid,
          username,
          datas: {
            uid,
            email,
            username,
            image,
            has_premium: false,
          },
          is_drawer_open: false,
          storage_type: "localStorage",
        });

        if (insertUserError) {
          console.error("Error inserting user:", insertUserError.message);
        }

        const { error: insertSettingsError } = await supabase
          .from("user_settings")
          .upsert(
            {
            uid,
            app_language: (navigator.language || "en").split("-")[0],
            app_font: {
              name: "Source Sans Pro",
              value: "'Source Sans Pro', sans-serif",
            },
            current_theme: {
              name: "paper",
              main: "#4b5563",
              card: "#f9fafb",
              text: "#111827",
              subtext: "#6b7280",
              background: "#ffffff",
              accent: "#4b5563",
              border: "#e5e7eb",
              main_hover: "#374151",
            },
            clipboard_text: "Welcome to the premium!",
            active_tab: "clipboard",
            todo_active_tab: "active",
            settings_drawer_open: false,
            share_drawer_open: false,
            info_drawer_open: false,
            },
            { onConflict: "uid", ignoreDuplicates: true },
          );

        if (insertSettingsError) {
          console.error(
            "Error inserting settings:",
            insertSettingsError.message,
          );
        }

        if (insertUserError || insertSettingsError) {
          // Show once per session; never retry in a loop.
          try {
            if (sessionStorage.getItem(RELOAD_FLAG + "Failed")) return;
            sessionStorage.setItem(RELOAD_FLAG + "Failed", "1");
          } catch {
            /* ignore */
          }
          toast({
            title: t("registerFailed"),
            description: t("registerFailedDesc"),
            variant: "destructive",
          });
          return;
        }

        // Both rows exist: reload at most once per session.
        try {
          if (sessionStorage.getItem(RELOAD_FLAG)) return;
          sessionStorage.setItem(RELOAD_FLAG, "1");
        } catch {
          return; // cannot guarantee a single reload
        }
        location.reload();
      }
    };

    const checkAndRegister = async () => {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (error || !user) return;

      await registerUserIfNeeded(user);
    };

    checkAndRegister();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
