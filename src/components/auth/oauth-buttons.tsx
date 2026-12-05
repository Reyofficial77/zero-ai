"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/primitives";
import { GitHubLogo, GoogleLogo } from "@/components/ui/icons";

export function OAuthButtons({ callbackUrl = "/" }: { callbackUrl?: string }) {
  const [busy, setBusy] = useState<"google" | "github" | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function launch(provider: "google" | "github") {
    setErr(null);
    setBusy(provider);
    try {
      await signIn(provider, { callbackUrl });
    } catch {
      setErr(`Could not connect to ${provider === "google" ? "Google" : "GitHub"}. Try again.`);
      setBusy(null);
    }
  }

  return (
    <div className="space-y-2.5">
      {err && (
        <div role="alert" className="rounded-field border border-danger/50 bg-danger/10 px-3 py-2 text-xs text-danger">
          {err}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Button
          type="button"
          variant="secondary"
          disabled={busy !== null}
          onClick={() => launch("google")}
          className="whitespace-nowrap"
        >
          <GoogleLogo />
          <span>{busy === "google" ? "Connecting..." : "Google"}</span>
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={busy !== null}
          onClick={() => launch("github")}
          className="whitespace-nowrap"
        >
          <GitHubLogo />
          <span>{busy === "github" ? "Connecting..." : "GitHub"}</span>
        </Button>
      </div>
    </div>
  );
}
