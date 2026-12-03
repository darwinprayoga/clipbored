"use client";

import { useMemo, useState } from "react";
import { useToast } from "@/components/ui/use-toast";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { useMediaQuery } from "@/hooks/use-media-query";
import { adminSetPremium } from "@/utils/subscription-utils";
import type { AdminUserRow } from "@/types/subscription";
import { errMessage } from "./format";

type Filter = "all" | "premium" | "free";

/** Below Tailwind's `sm`: rows instead of a table that scrolls the button away. */
const PHONE_QUERY = "(max-width: 639.98px)";

export function UsersTab({
  users,
  onChanged,
}: {
  users: AdminUserRow[];
  onChanged: () => Promise<void>;
}) {
  const { toast } = useToast();
  const phone = useMediaQuery(PHONE_QUERY);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [target, setTarget] = useState<AdminUserRow | null>(null);
  const [busy, setBusy] = useState(false);

  const premiumCount = users.filter((u) => u.hasPremium).length;
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter(
      (u) =>
        (filter === "all" || (filter === "premium") === u.hasPremium) &&
        (!q ||
          (u.username ?? "").toLowerCase().includes(q) ||
          (u.email ?? "").toLowerCase().includes(q)),
    );
  }, [users, filter, query]);

  const confirm = async () => {
    if (!target) return;
    setBusy(true);
    try {
      await adminSetPremium(target.uid, !target.hasPremium);
      toast({ title: target.hasPremium ? "Premium revoked" : "Premium granted" });
      setTarget(null);
      await onChanged();
    } catch (e) {
      toast({ title: "Action failed", description: errMessage(e), variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const filters: Filter[] = ["all", "premium", "free"];

  return (
    <div className="space-y-4" data-testid="tab-users">
      <p className="text-sm text-muted-foreground" data-testid="users-counts">
        {users.length} users, {premiumCount} premium
      </p>
      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <Button
            key={f}
            size="sm"
            className="min-h-10 max-sm:h-9 max-sm:min-h-9 capitalize"
            variant={filter === f ? "default" : "outline"}
            aria-pressed={filter === f}
            data-testid={`user-filter-${f}`}
            onClick={() => setFilter(f)}
          >
            {f}
          </Button>
        ))}
      </div>
      <Input
        type="search"
        aria-label="Search users"
        placeholder="Search username or email"
        className="h-10"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {visible.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground" data-testid="users-empty">
          {users.length === 0 ? "No users yet." : "No users match this filter."}
        </p>
      ) : phone ? (
        <ul className="divide-y rounded-lg border">
          {visible.map((u) => (
            <li key={u.uid} data-testid="user-row" className="flex items-center gap-2 px-3 py-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-semibold">{u.username ?? "-"}</span>
                  <Badge variant={u.hasPremium ? "default" : "secondary"}>
                    {u.hasPremium ? "Premium" : "Free"}
                  </Badge>
                </div>
                <div className="truncate text-xs text-muted-foreground">
                  {u.email ?? "-"} · {u.storageType ?? "-"}
                </div>
              </div>
              <Button
                size="sm"
                className="shrink-0"
                variant={u.hasPremium ? "outline" : "default"}
                data-testid="toggle-premium"
                aria-label={u.hasPremium ? "Revoke premium" : "Grant premium"}
                onClick={() => setTarget(u)}
              >
                {u.hasPremium ? "Revoke" : "Grant"}
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-muted text-muted-foreground">
              <tr>
                <th className="p-3 font-medium">Username</th>
                <th className="p-3 font-medium">Email</th>
                <th className="p-3 font-medium">Plan</th>
                <th className="p-3 font-medium">Sync</th>
                <th className="p-3 font-medium"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {visible.map((u) => (
                <tr key={u.uid} data-testid="user-row" className="border-t">
                  <td className="p-3">{u.username ?? "-"}</td>
                  <td className="p-3">{u.email ?? "-"}</td>
                  <td className="p-3">
                    <Badge variant={u.hasPremium ? "default" : "secondary"}>
                      {u.hasPremium ? "Premium" : "Free"}
                    </Badge>
                  </td>
                  <td className="p-3">{u.storageType ?? "-"}</td>
                  <td className="p-3 text-right">
                    <Button
                      size="sm"
                      className="min-h-10 max-sm:h-9 max-sm:min-h-9"
                      variant={u.hasPremium ? "outline" : "default"}
                      data-testid="toggle-premium"
                      onClick={() => setTarget(u)}
                    >
                      {u.hasPremium ? "Revoke premium" : "Grant premium"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <AlertDialog open={!!target} onOpenChange={(o) => !o && !busy && setTarget(null)}>
        <AlertDialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {target?.hasPremium ? "Revoke premium?" : "Grant premium?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {target?.hasPremium ? "Remove" : "Give"} premium {target?.hasPremium ? "from" : "to"}{" "}
              {target?.username ?? target?.email ?? target?.uid}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy} className="min-h-10 max-sm:h-9 max-sm:min-h-9">Cancel</AlertDialogCancel>
            <AlertDialogAction
              data-testid="confirm-premium"
              disabled={busy}
              className="min-h-10 max-sm:h-9 max-sm:min-h-9"
              onClick={(e) => {
                e.preventDefault();
                void confirm();
              }}
            >
              {busy ? "Working..." : "Confirm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
