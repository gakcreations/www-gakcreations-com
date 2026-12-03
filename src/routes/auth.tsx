import { useState } from "react";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { SiteHeader } from "@/components/SiteChrome";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/auth")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: "/photo-studio" });
  },
  head: () => ({
    meta: [
      { title: "Owner sign-in | GAK Creations" },
      { name: "description", content: "Sign-in for the GAK Creations shop owner." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn(provider: "google" | "lovable") {
    setBusy(true);
    setError(null);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: `${window.location.origin}/auth`,
    });
    if (result.redirected) return;
    if (result.error) {
      setBusy(false);
      setError("Sign-in didn’t finish. Please try again.");
      return;
    }
    await navigate({ to: "/photo-studio", replace: true });
  }

  return (
    <div className="min-h-screen bg-paper font-body text-ink">
      <SiteHeader />
      <main className="mx-auto max-w-xl px-6 py-16 md:py-24">
        <p className="eyebrow">GAK Creations · Owner area</p>
        <h1 className="mt-5 font-display text-5xl leading-tight">Sign in.</h1>
        <p className="mt-5 leading-relaxed text-ink-soft">
          The photo studio is private to the shop owner. Sign in to upload listing photos and tidy them up.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:max-w-xs">
          <Button disabled={busy} onClick={() => void signIn("google")}>Continue with Google</Button>
          <Button variant="outline" disabled={busy} onClick={() => void signIn("lovable")}>Continue with Lovable</Button>
        </div>
        {error && <p role="alert" className="mt-5 text-sm text-destructive">{error}</p>}
      </main>
    </div>
  );
}
