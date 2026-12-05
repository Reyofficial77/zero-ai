"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Check,
  Code2,
  FolderGit2,
  LogOut,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  Pin,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/icons";
import { PLANS } from "@/lib/constants";
import type { QuotaView } from "@/lib/quota";
import { cn, relativeReset } from "@/lib/utils";

export type SidebarThread = {
  id: string;
  title: string;
  isPinned: boolean;
  activeModel: string;
  updatedAt: string;
};

export type ShellUser = {
  id: string;
  name: string | null;
  email: string;
  preferredModel: string;
};

type Props = {
  user: ShellUser;
  quota: QuotaView;
  initialThreads: SidebarThread[];
  mobileOpen?: boolean;
  onMobileClose?: () => void;
};

export function Sidebar({ user, quota, initialThreads, mobileOpen = false, onMobileClose }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [threads, setThreads] = useState<SidebarThread[]>(initialThreads);
  const [filter, setFilter] = useState("");
  const [showFilter, setShowFilter] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [menuId, setMenuId] = useState<string | null>(null);

  useEffect(() => {
    if (!mobileOpen && !menuId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (menuId) setMenuId(null);
        else if (mobileOpen) onMobileClose?.();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen, menuId, onMobileClose]);

  const visibleThreads = threads.filter((t) =>
    !filter.trim() ? true : t.title.toLowerCase().includes(filter.toLowerCase()),
  );
  const pct = Math.max(0, Math.min(100, Math.round((quota.creditsLeft / quota.creditLimit) * 100)));
  const planName = PLANS[quota.plan].name;
  const initials = (user.name || user.email).slice(0, 2).toUpperCase();

  async function renameThread(id: string) {
    const title = editTitle.trim();
    setEditingId(null);
    if (!title) return;
    setThreads((prev) => prev.map((t) => (t.id === id ? { ...t, title } : t)));
    await fetch(`/api/threads/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
  }

  async function togglePin(t: SidebarThread) {
    setMenuId(null);
    const next = !t.isPinned;
    setThreads((prev) =>
      prev
        .map((x) => (x.id === t.id ? { ...x, isPinned: next } : x))
        .sort((a, b) => Number(b.isPinned) - Number(a.isPinned)),
    );
    await fetch(`/api/threads/${t.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPinned: next }),
    });
  }

  async function deleteThread(id: string) {
    setMenuId(null);
    setThreads((prev) => prev.filter((t) => t.id !== id));
    await fetch(`/api/threads/${id}`, { method: "DELETE" });
    if (pathname === `/chat/${id}`) router.push("/");
  }

  const navItems: { href: string; label: string; icon: ReactNode; shortcut?: string; badge?: string }[] = [
    { href: "/search", label: "Search", icon: <Search className="h-4 w-4" />, shortcut: "Ctrl+Shift+K" },
    {
      href: "/code",
      label: "Code",
      icon: <Code2 className="h-4 w-4" />,
      badge: quota.plan === "free" ? "Upgrade" : undefined,
    },
    { href: "/customize", label: "Customize", icon: <SlidersHorizontal className="h-4 w-4" />, badge: "MCP" },
    { href: "/workspace", label: "Workspace", icon: <FolderGit2 className="h-4 w-4" />, badge: "App" },
  ];

  const inner = (
    <div className="flex h-full flex-col justify-between bg-card text-fg">
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex items-center justify-between px-4 py-4">
          <Link href="/" onClick={onMobileClose} className="flex items-center gap-2.5">
            <BrandLogo className="h-6 w-6 text-fg" />
            <span className="font-display text-lg text-fg">Zero AI</span>
          </Link>
          {onMobileClose && (
            <button
              type="button"
              onClick={onMobileClose}
              aria-label="Close menu"
              className="focus-ring flex h-11 w-11 items-center justify-center rounded-lg text-fg-2 hover:bg-control lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <nav aria-label="Primary Navigation" className="space-y-1 px-2.5">
          <Link
            href="/"
            onClick={onMobileClose}
            className={cn(
              "focus-ring flex min-h-[40px] items-center justify-between rounded-[9px] px-2.5 text-sm font-medium transition",
              pathname === "/" ? "bg-control text-fg" : "text-fg-2 hover:bg-control hover:text-fg",
            )}
          >
            <span className="flex items-center gap-2.5">
              <Plus className="h-4 w-4" />
              New Chat
            </span>
            <span className="text-[11px] text-fg-placeholder">Ctrl+Shift+O</span>
          </Link>

          {navItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onMobileClose}
                className={cn(
                  "focus-ring flex min-h-[40px] items-center justify-between rounded-[9px] px-2.5 text-sm transition",
                  active ? "bg-control font-medium text-fg" : "text-fg-2 hover:bg-control hover:text-fg",
                )}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  {item.label}
                </span>
                {item.shortcut && <span className="text-[11px] text-fg-placeholder">{item.shortcut}</span>}
                {item.badge && (
                  <span
                    className={cn(
                      "rounded-md border px-1.5 py-0.5 text-[10px] font-semibold",
                      item.badge === "Upgrade" || item.badge === "App"
                        ? "border-accent/40 bg-[#1B3244] text-[#6CB9ED]"
                        : "border-line bg-panel text-fg-2",
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="mt-5 flex items-center justify-between px-4 pb-2">
          <span className="text-xs font-medium text-fg-muted">Chat and Work</span>
          <button
            type="button"
            onClick={() => setShowFilter((v) => !v)}
            aria-label="Filter threads"
            className="focus-ring rounded p-1 text-fg-muted hover:bg-control hover:text-fg"
          >
            <Search className="h-3.5 w-3.5" />
          </button>
        </div>

        {showFilter && (
          <div className="px-3 pb-2">
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter history..."
              className="h-8 w-full rounded-lg border border-line bg-app px-2.5 text-xs text-fg placeholder:text-fg-placeholder focus:border-accent focus:outline-none"
            />
          </div>
        )}

        <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2.5 pb-3">
          {visibleThreads.length === 0 && (
            <p className="px-2.5 py-2 text-xs text-fg-placeholder">No conversations yet.</p>
          )}
          {visibleThreads.map((t) => {
            const active = pathname === `/chat/${t.id}`;
            return (
              <div
                key={t.id}
                className={cn(
                  "group relative flex items-center rounded-[9px] text-[13px] transition",
                  active ? "bg-control text-fg" : "text-fg-2 hover:bg-control/70 hover:text-fg",
                )}
              >
                {editingId === t.id ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void renameThread(t.id);
                    }}
                    className="flex flex-1 items-center gap-1 px-2 py-1"
                  >
                    <input
                      autoFocus
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="h-7 flex-1 rounded border border-accent bg-app px-2 text-xs text-fg focus:outline-none"
                    />
                    <button type="submit" aria-label="Save title" className="p-1 text-accent">
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  </form>
                ) : (
                  <>
                    <Link
                      href={`/chat/${t.id}`}
                      onClick={onMobileClose}
                      className="flex min-w-0 flex-1 items-center gap-2 px-2.5 py-2"
                    >
                      {t.isPinned ? (
                        <Pin className="h-3.5 w-3.5 shrink-0 text-accent" />
                      ) : (
                        <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-70" />
                      )}
                      <span className="truncate">{t.title}</span>
                    </Link>
                    <button
                      type="button"
                      aria-label="Thread options"
                      onClick={() => setMenuId((cur) => (cur === t.id ? null : t.id))}
                      className="mr-1 rounded p-1 text-fg-muted opacity-0 transition hover:text-fg group-hover:opacity-100 focus:opacity-100"
                    >
                      <MoreHorizontal className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}

                {menuId === t.id && (
                  <div className="absolute right-2 top-9 z-30 w-36 rounded-field border border-line-elevated bg-elevated p-1 shadow-float">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuId(null);
                        setEditingId(t.id);
                        setEditTitle(t.title);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-fg hover:bg-control"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Rename
                    </button>
                    <button
                      type="button"
                      onClick={() => togglePin(t)}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-fg hover:bg-control"
                    >
                      <Pin className="h-3.5 w-3.5" /> {t.isPinned ? "Unpin" : "Pin"}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteThread(t.id)}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-danger hover:bg-control"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Account Footer + AI Credits Card */}
      <div className="space-y-3 border-t border-line bg-card p-3">
        <div
          className={cn(
            "space-y-2 rounded-field border p-2.5",
            quota.exhausted ? "border-warning bg-[#2A241A]" : "border-line bg-panel",
          )}
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-fg-2">AI Credits</span>
            <span className={cn("font-semibold", quota.exhausted ? "text-warning" : "text-accent")}>
              {quota.creditsLeft.toLocaleString("en-US")} / {quota.creditLimit.toLocaleString("en-US")}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-control">
            <div
              className={cn("h-full rounded-full transition-all", quota.exhausted ? "bg-warning" : "bg-accent")}
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className={cn("text-[11px]", quota.exhausted ? "text-warning" : "text-fg-muted")}>
            {quota.exhausted ? `Resets in ${relativeReset(quota.resetAt)}` : "Resets daily"}
          </p>
          <Link
            href="/pricing"
            onClick={onMobileClose}
            className="focus-ring flex h-8 w-full items-center justify-center rounded-lg border border-accent/50 bg-[#1B3244] text-xs font-semibold text-fg transition hover:bg-accent"
          >
            {quota.plan === "free" ? "Upgrade Plan" : "Manage Plan"}
          </Link>
        </div>

        <div className="flex items-center justify-between gap-2">
          <Link href="/settings" onClick={onMobileClose} className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-fg">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-fg">{user.name || user.email}</p>
              <p className="text-[11px] text-fg-muted">{planName}</p>
            </div>
          </Link>
          <div className="flex items-center gap-1">
            <Link
              href="/settings"
              onClick={onMobileClose}
              aria-label="Settings"
              className="focus-ring flex h-8 w-8 items-center justify-center rounded-lg text-fg-muted hover:bg-control hover:text-fg"
            >
              <Settings className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/login" })}
              aria-label="Sign out"
              className="focus-ring flex h-8 w-8 items-center justify-center rounded-lg text-fg-muted hover:bg-control hover:text-danger"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden h-dvh w-[231px] shrink-0 border-r border-line lg:block">{inner}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-dimmed/85" onClick={onMobileClose} aria-hidden="true" />
          <aside className="relative z-10 h-dvh w-[308px] border-r border-line shadow-float">{inner}</aside>
        </div>
      )}
    </>
  );
}
