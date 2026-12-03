"use client";

import Link from "next/link";
import { Loader2, RefreshCw } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RequestsTab } from "./requests-tab";
import { UsersTab } from "./users-tab";
import { useAdminData } from "./use-admin-data";

const Center = ({ children, ...p }: { children: React.ReactNode; "data-testid"?: string }) => (
  <main className="flex min-h-screen items-center justify-center bg-background p-4 text-foreground" {...p}>
    {children}
  </main>
);

function Dashboard({ email }: { email: string }) {
  const { requests, users, loading, loaded, error, refresh } = useAdminData(true);
  const { toast } = useToast();
  const onChanged = async () => {
    try {
      await refresh();
    } catch {
      toast({ title: "Refresh failed", variant: "destructive" });
    }
  };

  return (
    <main
      data-testid="admin-dashboard"
      className="mx-auto min-h-screen w-full max-w-4xl overflow-x-hidden bg-background px-3 py-4 text-foreground sm:px-4 sm:py-6"
    >
      <header className="mb-4 sm:mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-bold">Admin</h1>
          <p className="break-all text-sm text-muted-foreground">{email}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" className="min-h-10 max-sm:h-9 max-sm:min-h-9">
            <Link href="/">Back to app</Link>
          </Button>
          <Button
            variant="outline"
            className="min-h-10 max-sm:h-9 max-sm:min-h-9"
            data-testid="admin-refresh"
            onClick={() => void refresh()}
            disabled={loading}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden />
            Refresh
          </Button>
        </div>
      </header>

      {error && (
        <div data-testid="admin-error" role="alert" className="mb-4 rounded-lg border border-destructive/50 p-4">
          <p className="break-words text-sm text-destructive">{error}</p>
          <Button className="mt-2 min-h-10 max-sm:h-9 max-sm:min-h-9" variant="outline" onClick={() => void refresh()}>
            Retry
          </Button>
        </div>
      )}

      {!loaded && !error ? (
        <p className="animate-pulse py-12 text-center text-sm text-muted-foreground">Loading admin data...</p>
      ) : loaded ? (
        <Tabs defaultValue="requests">
          <TabsList>
            <TabsTrigger value="requests" className="min-h-9">Requests</TabsTrigger>
            <TabsTrigger value="users" className="min-h-9">Users</TabsTrigger>
          </TabsList>
          <TabsContent value="requests" className="mt-4">
            <RequestsTab requests={requests} onChanged={onChanged} />
          </TabsContent>
          <TabsContent value="users" className="mt-4">
            <UsersTab users={users} onChanged={onChanged} />
          </TabsContent>
        </Tabs>
      ) : null}
    </main>
  );
}

export function AdminGate() {
  const { thisUser, isAdmin, isLoading, authResolved, signInWithGoogle } = useAuth();
  const { toast } = useToast();

  if (isLoading || !authResolved) {
    return (
      <Center>
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" aria-label="Loading" />
      </Center>
    );
  }

  if (!thisUser) {
    return (
      <Center data-testid="admin-signin">
        <div className="w-full max-w-sm space-y-4 rounded-lg border bg-card p-6 text-center text-card-foreground">
          <h1 className="text-xl font-bold">Admin sign-in</h1>
          <Button
            className="min-h-10 max-sm:h-9 max-sm:min-h-9 w-full"
            onClick={() =>
              signInWithGoogle("/admin").catch((e) =>
                toast({ title: "Sign-in failed", description: String(e?.message ?? e), variant: "destructive" }),
              )
            }
          >
            Sign in with Google
          </Button>
        </div>
      </Center>
    );
  }

  if (!isAdmin) {
    return (
      <Center data-testid="admin-forbidden">
        <div className="space-y-4 text-center">
          <h1 className="text-xl font-bold">403 — not authorized</h1>
          <Link href="/" className="text-primary underline">
            Back to app
          </Link>
        </div>
      </Center>
    );
  }

  return <Dashboard email={thisUser.email ?? ""} />;
}
