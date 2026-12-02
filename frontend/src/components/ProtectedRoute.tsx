import type { ReactNode } from "react";
import { Link, Navigate } from "react-router-dom";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Card, Loading } from "@/components/ui/primitives";
import { useAuth } from "@/contexts/AuthContext";

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { configured, ready, session } = useAuth();

  if (!configured) {
    return (
      <div className="min-h-screen">
        <SiteHeader />
        <main className="mx-auto max-w-lg px-4 py-20">
          <Card>
            <h1 className="text-lg font-semibold">Authentication is not configured</h1>
            <p className="mt-3 text-sm text-muted-foreground">
              Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to enable sign in. The
              dashboard intentionally does not invent a session.
            </p>
            <Link to="/" className="mt-4 inline-block text-sm text-accent hover:underline">
              Back to home
            </Link>
          </Card>
        </main>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loading label="Checking your session…" />
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
