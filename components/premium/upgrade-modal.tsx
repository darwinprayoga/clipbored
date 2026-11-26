"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { useLanguage } from "@/contexts/language-context";
import { useAuth } from "@/contexts/auth-context";
import {
  createRequest,
  validateEmail,
  validateName,
  validateRequest,
  validateWhatsapp,
} from "@/utils/subscription-utils";
import type { RequestFieldError, RequestInput } from "@/types/subscription";
import type { TranslationKey } from "@/translations";
import { CheckCircle2 } from "lucide-react";

type Errors = Partial<Record<keyof RequestInput, RequestFieldError>>;

/** Upgrade button: opens the modal, or asks anonymous users to sign in. */
export function UpgradeButton({
  onOpen,
  size = "sm",
  label,
}: {
  onOpen: () => void;
  size?: "sm" | "default";
  label?: string;
}) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const { thisUser, signInWithGoogle } = useAuth();

  const click = () => {
    if (!thisUser) {
      toast({
        title: t("loginRequired"),
        description: t("loginBeforeSubscribing"),
        variant: "destructive",
      });
      void signInWithGoogle();
      return;
    }
    onOpen();
  };

  return (
    <Button size={size} onClick={click} data-testid="upgrade-button">
      {label ?? t("upgradeToPremium")}
    </Button>
  );
}

export function UpgradeModal({
  open,
  onOpenChange,
  onChanged,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called after a request exists (created, or one was already open). */
  onChanged: () => void | Promise<void>;
}) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const { thisUser } = useAuth();
  const [values, setValues] = useState<RequestInput>({
    name: "",
    email: "",
    whatsapp: "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  // Fresh form (prefilled from the signed-in account) each time it opens.
  useEffect(() => {
    if (!open) return;
    const meta = (thisUser?.user_metadata ?? {}) as Record<string, any>;
    setValues({
      name: String(meta.full_name ?? meta.name ?? ""),
      email: thisUser?.email ?? "",
      whatsapp: "",
    });
    setErrors({});
    setSent(false);
    setSending(false);
  }, [open, thisUser]);

  const validators = {
    name: validateName,
    email: validateEmail,
    whatsapp: validateWhatsapp,
  } as const;

  const setField = (field: keyof RequestInput, value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    if (errors[field]) {
      setErrors((e) => ({ ...e, [field]: validators[field](value) }));
    }
  };

  const blurField = (field: keyof RequestInput) =>
    setErrors((e) => ({ ...e, [field]: validators[field](values[field]) }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!thisUser || sending) return;
    const found = validateRequest(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSending(true);
    try {
      await createRequest(thisUser.id, values);
      setSent(true);
      await onChanged();
    } catch (error: any) {
      if (error?.code === "23505") {
        // An open request already exists: show it instead of an error.
        toast({ title: t("requestAlreadyOpen") });
        await onChanged();
        onOpenChange(false);
      } else {
        console.error("Failed to create request:", error);
        toast({
          title: t("requestFailed"),
          description: t("somethingWentWrong"),
          variant: "destructive",
        });
      }
    } finally {
      setSending(false);
    }
  };

  const err = (f: keyof RequestInput) => errors[f];

  return (
    <Dialog open={open} onOpenChange={(o) => !sending && onOpenChange(o)}>
      <DialogContent data-testid="upgrade-modal" className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("upgradeModalTitle")}</DialogTitle>
          <DialogDescription>{t("upgradeModalDesc")}</DialogDescription>
        </DialogHeader>

        {sent ? (
          <div
            className="flex flex-col items-center gap-3 py-4 text-center"
            data-testid="upgrade-success"
          >
            <CheckCircle2 className="h-10 w-10 text-green-500" />
            <p className="font-medium">{t("requestSentTitle")}</p>
            <p className="text-sm text-muted-foreground">{t("requestSentDesc")}</p>
            <Button onClick={() => onOpenChange(false)}>{t("done")}</Button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="upgrade-name">{t("name")}</Label>
              <Input
                id="upgrade-name"
                data-testid="upgrade-name"
                value={values.name}
                autoComplete="name"
                placeholder={t("yourName")}
                aria-invalid={!!err("name")}
                onChange={(e) => setField("name", e.target.value)}
                onBlur={() => blurField("name")}
              />
              {err("name") && (
                <p
                  className="text-xs text-red-500"
                  data-testid="upgrade-error-name"
                >
                  {t(err("name") as TranslationKey)}
                </p>
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="upgrade-email">{t("email")}</Label>
              <Input
                id="upgrade-email"
                data-testid="upgrade-email"
                type="email"
                value={values.email}
                autoComplete="email"
                placeholder={t("yourEmail")}
                aria-invalid={!!err("email")}
                onChange={(e) => setField("email", e.target.value)}
                onBlur={() => blurField("email")}
              />
              {err("email") && (
                <p
                  className="text-xs text-red-500"
                  data-testid="upgrade-error-email"
                >
                  {t(err("email") as TranslationKey)}
                </p>
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="upgrade-whatsapp">{t("whatsappLabel")}</Label>
              <Input
                id="upgrade-whatsapp"
                data-testid="upgrade-whatsapp"
                type="tel"
                inputMode="tel"
                value={values.whatsapp}
                autoComplete="tel"
                placeholder="+628123456789"
                aria-invalid={!!err("whatsapp")}
                onChange={(e) => setField("whatsapp", e.target.value)}
                onBlur={() => blurField("whatsapp")}
              />
              {err("whatsapp") ? (
                <p
                  className="text-xs text-red-500"
                  data-testid="upgrade-error-whatsapp"
                >
                  {t(err("whatsapp") as TranslationKey)}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  {t("whatsappHint")}
                </p>
              )}
            </div>
            <DialogFooter>
              <Button
                type="submit"
                disabled={sending}
                data-testid="upgrade-submit"
              >
                {sending ? t("sending") : t("sendRequest")}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
