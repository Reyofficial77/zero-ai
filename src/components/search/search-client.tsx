"use client";

import { useState } from "react";
import Link from "next/link";
import { Search as SearchIcon } from "lucide-react";
import type { ShellUser, SidebarThread } from "@/components/layout/sidebar";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { Input } from "@/components/ui/primitives";
import type { QuotaView } from "@/lib/quota";

type SearchHit = {
  threadId: string;
  threadTitle: string;
  messageId: string;
  snippet: string;
  createdAt: string;
};

export function SearchClient({
  user,
  quota,
  threads,
}: {
  user: ShellUser;
  quota: QuotaView;
  threads: SidebarThread[];
}) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<SearchHit[]>([]);
  const [searched, setSearched] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    setBusy(true);
    const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
    const data = await res.json().catch(() => ({ results: [] }));
    setResults(data.results ?? []);
    setSearched(true);
    setBusy(false);
  }

  return (
    <WorkspaceShell user={user} quota={quota} initialThreads={threads} title="Search History">
      <div className="mx-auto w-full max-w-[780px] space-y-6 px-4 py-10">
        <div className="space-y-1">
          <h1 className="font-display text-3xl text-fg">Search conversations</h1>
          <p className="text-sm text-fg-2">Hybrid keyword and pgvector semantic search across your history.</p>
        </div>

        <form onSubmit={onSearch} className="flex gap-2">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by topic, code snippet, or concept..."
            autoFocus
          />
          <button
            type="submit"
            disabled={busy}
            className="focus-ring inline-flex min-h-[44px] items-center gap-2 rounded-field bg-accent px-4 text-sm font-semibold text-fg hover:bg-accent-hover disabled:opacity-45"
          >
            <SearchIcon className="h-4 w-4" />
            {busy ? "Searching..." : "Search"}
          </button>
        </form>

        <div className="space-y-2.5">
          {searched && results.length === 0 && (
            <p className="rounded-field border border-line bg-card p-4 text-sm text-fg-muted">
              No matching messages found.
            </p>
          )}
          {results.map((r) => (
            <Link
              key={`${r.threadId}-${r.messageId}`}
              href={`/chat/${r.threadId}`}
              className="block rounded-field border border-line bg-card p-4 transition hover:border-accent"
            >
              <p className="text-sm font-semibold text-fg">{r.threadTitle}</p>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-fg-2">{r.snippet}</p>
            </Link>
          ))}
        </div>
      </div>
    </WorkspaceShell>
  );
}
