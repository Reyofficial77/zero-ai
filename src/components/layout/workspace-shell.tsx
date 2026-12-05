"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Menu, Plus } from "lucide-react";
import { Sidebar, type ShellUser, type SidebarThread } from "@/components/layout/sidebar";
import type { QuotaView } from "@/lib/quota";

export function WorkspaceShell({
  user,
  quota,
  initialThreads,
  title = "Zero AI",
  headerRight,
  mobileSubtitle,
  children,
}: {
  user: ShellUser;
  quota: QuotaView;
  initialThreads: SidebarThread[];
  title?: string;
  headerRight?: ReactNode;
  mobileSubtitle?: ReactNode;
  children: ReactNode;
}) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "o") {
        e.preventDefault();
        router.push("/");
      }
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        router.push("/search");
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  return (
    <div className="flex min-h-dvh w-full bg-app text-fg">
      <Sidebar
        user={user}
        quota={quota}
        initialThreads={initialThreads}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-line px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="focus-ring flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-card text-fg lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="truncate font-display text-lg text-fg lg:font-sans lg:text-sm lg:font-medium">
                {title}
              </div>
              {mobileSubtitle && <div className="truncate text-xs text-fg-muted lg:hidden">{mobileSubtitle}</div>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {headerRight}
            <button
              type="button"
              onClick={() => router.push("/")}
              aria-label="New Chat"
              className="focus-ring flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-card text-fg lg:hidden"
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>
        </header>
        <main className="flex min-h-0 flex-1 flex-col">{children}</main>
      </div>
    </div>
  );
}
