"use client";

import { useCallback, useEffect, useState } from "react";
import { useLanguage } from "@/contexts/language-context";
import { useAuth } from "@/contexts/auth-context";
import { getMyRequests } from "@/utils/subscription-utils";
import type { SubscriptionRequest } from "@/types/subscription";
import { UpgradeButton, UpgradeModal } from "./upgrade-modal";
import { RequestStatusCard } from "./request-status-card";
import { isPlayStoreApp } from "@/lib/store-build";

/**
 * Non-premium block: what premium gives, the user's latest request (if any)
 * and the Upgrade button. Loads the request when mounted (drawer/tab open).
 */
export function PremiumSection() {
  const { t } = useLanguage();
  const { thisUser, refreshProfile } = useAuth();
  const [request, setRequest] = useState<SubscriptionRequest | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const uid = thisUser?.id;

  const load = useCallback(async () => {
    if (!uid) return;
    try {
      const list = await getMyRequests(uid);
      setRequest(list[0] ?? null);
    } catch (error) {
      console.error("Failed to load subscription request:", error);
    }
  }, [uid]);

  useEffect(() => {
    void load();
    void refreshProfile();
  }, [load, refreshProfile]);

  const showButton = !request || request.status === "cancelled";

  // Google Play build: nothing that sells or explains a payment (see lib/store-build.ts)
  if (isPlayStoreApp()) {
    return (
      <div data-testid="premium-play-notice">
        <h4 className="text-sm font-medium">{t("premiumStatus")}</h4>
        <p className="text-xs text-muted-foreground">{t("noActiveSubscription")}</p>
        <p className="text-xs text-muted-foreground mt-1">{t("premiumNotInApp")}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div>
        <h4 className="text-sm font-medium">{t("premiumStatus")}</h4>
        <p className="text-xs text-muted-foreground">{t("noActiveSubscription")}</p>
        <p className="text-xs text-muted-foreground mt-1">{t("premiumBenefits")}</p>
      </div>

      {request && (
        <RequestStatusCard
          request={request}
          onChanged={load}
          onRequestAgain={() => setModalOpen(true)}
        />
      )}

      {showButton && (
        <UpgradeButton onOpen={() => setModalOpen(true)} />
      )}

      <UpgradeModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        onChanged={load}
      />
    </div>
  );
}
