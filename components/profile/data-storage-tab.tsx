"use client";

import { useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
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
import { useLanguage } from "@/contexts/language-context";
import { Cloud, HardDrive, Info } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { PremiumSection } from "@/components/premium/premium-section";
import type { DataStorageTabProps } from "./types";

type Confirm = null | "cloud" | "account";

export function DataStorageTab({
  storageType,
  openResetDialog,
  isLoggedIn,
  onExport,
  onImport,
  onDeleteCloudData,
  onDeleteAccount,
}: DataStorageTabProps) {
  const { t } = useLanguage();
  const fileRef = useRef<HTMLInputElement>(null);
  const modeRef = useRef<"merge" | "replace">("merge");
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [busy, setBusy] = useState(false);

  const { hasPremium, setCloudEnabled } = useAuth();
  const isCloud = storageType === "cloud";

  const pickFile = (mode: "merge" | "replace") => {
    modeRef.current = mode;
    fileRef.current?.click();
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) await onImport(file, modeRef.current);
  };

  const runConfirmed = async () => {
    const action = confirm;
    setBusy(true);
    try {
      if (action === "cloud") await onDeleteCloudData();
      if (action === "account") await onDeleteAccount();
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-medium mb-2">{t("dataStorageOptions")}</h3>
        <p className="text-sm text-muted-foreground mb-4">
          {t("dataStorageOptionsDesc")}
        </p>
      </div>

      {isLoggedIn && !hasPremium && <PremiumSection />}

      {hasPremium && (
        <div className="flex items-center justify-between gap-3 rounded-md border p-3">
          <div>
            <h4 id="cloud-sync-label" className="text-sm font-medium">
              {t("cloudSyncToggle")}
            </h4>
            <p className="text-xs text-muted-foreground">
              {isCloud ? t("cloudSyncOnDesc") : t("cloudSyncOffDesc")}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isCloud}
            aria-labelledby="cloud-sync-label"
            data-testid="cloud-sync-toggle"
            onClick={() => setCloudEnabled(!isCloud)}
            className={`relative inline-flex h-6 w-11 max-sm:after:absolute max-sm:after:inset-x-0 max-sm:after:-inset-y-1.5 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              isCloud ? "bg-primary" : "bg-muted-foreground/30"
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                isCloud ? "translate-x-5" : "translate-x-0.5"
              }`}
            />
            <span className="sr-only">{isCloud ? t("cloudSyncOn") : t("cloudSyncOff")}</span>
          </button>
        </div>
      )}

      <RadioGroup value={storageType}>
        <div className="flex items-start space-x-2 mb-4">
          <RadioGroupItem
            value="localStorage"
            id="localStorage"
            disabled={isCloud}
          />
          <div className="grid gap-1.5">
            <Label
              htmlFor="localStorage"
              className={`font-medium flex items-center gap-2 ${
                isCloud ? "text-muted-foreground" : ""
              }`}
            >
              <HardDrive className="h-4 w-4" />
              {t("storageThisDevice")}
              <Badge variant={isCloud ? "outline" : "secondary"} className="ml-2">
                {t("default")}
              </Badge>
            </Label>
            <p className="text-sm text-muted-foreground">
              {t("storageThisDeviceDesc")}
            </p>
          </div>
        </div>

        <div className="flex items-start space-x-2">
          <RadioGroupItem value="cloud" id="cloud" disabled={!isCloud} />
          <div className="grid gap-1.5">
            <Label
              htmlFor="cloud"
              className={`font-medium flex items-center gap-2 ${
                !isCloud ? "text-muted-foreground" : ""
              }`}
            >
              <Cloud className="h-4 w-4" />
              {t("storageCloudSync")}
            </Label>
            <p className="text-sm text-muted-foreground">
              {t("storageCloudSyncDesc")}
            </p>
          </div>
        </div>
      </RadioGroup>

      <div className="pt-4 border-t space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-medium">{t("exportData")}</h4>
            <p className="text-xs text-muted-foreground">{t("exportDataDesc")}</p>
          </div>
          <Button variant="outline" size="sm" onClick={onExport}>
            {t("exportData")}
          </Button>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-medium">{t("importData")}</h4>
            <p className="text-xs text-muted-foreground">{t("importDataDesc")}</p>
          </div>
          <div className="flex flex-col gap-1">
            <Button variant="outline" size="sm" onClick={() => pickFile("merge")}>
              {t("importMerge")}
            </Button>
            <Button variant="outline" size="sm" onClick={() => pickFile("replace")}>
              {t("importReplace")}
            </Button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleFile}
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-medium">{t("resetAllData")}</h4>
            <p className="text-xs text-muted-foreground">
              {t("resetAllDataDesc")}
            </p>
          </div>
          {!isCloud && (
            <Button variant="destructive" size="sm" onClick={openResetDialog}>
              {t("resetNow")}
            </Button>
          )}
        </div>

        {isLoggedIn && (
          <>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-medium">{t("deleteCloudData")}</h4>
                <p className="text-xs text-muted-foreground">
                  {t("deleteCloudDataDesc")}
                </p>
              </div>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setConfirm("cloud")}
              >
                {t("delete")}
              </Button>
            </div>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-medium">{t("deleteAccount")}</h4>
                <p className="text-xs text-muted-foreground">
                  {t("deleteAccountDesc")}
                </p>
              </div>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setConfirm("account")}
              >
                {t("delete")}
              </Button>
            </div>
          </>
        )}
      </div>

      <div className="flex items-start gap-2 p-3 bg-amber-50 dark:bg-amber-950/30 rounded-md mt-4">
        <Info className="h-5 w-5 text-amber-500 mt-0.5 flex-shrink-0" />
        <div className="text-sm text-amber-800 dark:text-amber-300">
          <p className="font-medium">
            {t("currentStorage")}:{" "}
            {isCloud ? t("storageCloudSync") : t("storageThisDevice")}
          </p>
          <p className="mt-1">
            {isCloud ? t("cloudSyncInfo") : t("thisDeviceInfo")}
          </p>
        </div>
      </div>

      <AlertDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && !busy && setConfirm(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm === "account" ? t("deleteAccount") : t("deleteCloudData")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm === "account"
                ? t("deleteAccountDesc")
                : t("deleteCloudDataDesc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              onClick={(e) => {
                e.preventDefault();
                void runConfirmed();
              }}
              className="bg-red-500 hover:bg-red-600"
            >
              {t("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
