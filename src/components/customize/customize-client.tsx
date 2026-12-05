"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { ShellUser, SidebarThread } from "@/components/layout/sidebar";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { Button, Input } from "@/components/ui/primitives";
import type { QuotaView } from "@/lib/quota";
import { cn } from "@/lib/utils";

export type CustomItem = {
  id: string;
  kind: "mcp" | "skill";
  name: string;
  description: string | null;
  config: Record<string, unknown>;
  content: string | null;
  enabled: boolean;
};

export function CustomizeClient({
  user,
  quota,
  threads,
  initialItems,
}: {
  user: ShellUser;
  quota: QuotaView;
  threads: SidebarThread[];
  initialItems: CustomItem[];
}) {
  const [items, setItems] = useState<CustomItem[]>(initialItems);
  const [tab, setTab] = useState<"mcp" | "skill" | "json">("mcp");
  const [adding, setAdding] = useState(false);
  const [kind, setKind] = useState<"mcp" | "skill">("mcp");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [payload, setPayload] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!adding) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAdding(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [adding]);

  async function toggleItem(item: CustomItem) {
    const next = !item.enabled;
    setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, enabled: next } : x)));
    await fetch("/api/customizations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, enabled: next }),
    });
  }

  async function removeItem(id: string) {
    setItems((prev) => prev.filter((x) => x.id !== id));
    await fetch(`/api/customizations?id=${id}`, { method: "DELETE" });
  }

  async function createItem(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    let config: Record<string, unknown> = {};
    if (kind === "mcp" && payload.trim()) {
      try {
        config = JSON.parse(payload);
      } catch {
        return setErr("MCP configuration must be valid JSON");
      }
    }
    setBusy(true);
    const res = await fetch("/api/customizations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind,
        name,
        description,
        config,
        content: kind === "skill" ? payload : undefined,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setErr(data.error ?? "Failed to save");
    setItems((prev) => [data.item, ...prev]);
    setAdding(false);
    setName("");
    setDescription("");
    setPayload("");
  }

  const shown = items.filter((i) => i.kind === (tab === "skill" ? "skill" : "mcp"));

  return (
    <WorkspaceShell
      user={user}
      quota={quota}
      initialThreads={threads}
      title="Customize AI (MCP & Skills)"
      headerRight={
        <Button onClick={() => setAdding(true)} className="min-h-[36px] text-xs">
          <Plus className="h-3.5 w-3.5" /> Add MCP / Skill
        </Button>
      }
    >
      <div className="mx-auto w-full max-w-[920px] space-y-6 px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            {([
              ["mcp", "MCP Servers"],
              ["skill", "Skills (SKILL.md)"],
              ["json", "JSON Config"],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={cn(
                  "focus-ring rounded-[10px] border px-3.5 py-2 text-xs font-semibold transition",
                  tab === key
                    ? "border-accent bg-[#1B3244] text-fg"
                    : "border-line bg-card text-fg-2 hover:text-fg",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <Button onClick={() => setAdding(true)} className="sm:hidden">
            <Plus className="h-4 w-4" /> Add MCP / Skill
          </Button>
        </div>

        {tab === "json" ? (
          <pre className="overflow-x-auto rounded-card border border-line bg-code p-5 font-mono text-xs leading-relaxed text-[#E5E5E5]">
            {JSON.stringify(
              items.map(({ kind: k, name: n, enabled, config }) => ({ kind: k, name: n, enabled, config })),
              null,
              2,
            )}
          </pre>
        ) : shown.length === 0 ? (
          <div className="rounded-card border border-line bg-card p-6 text-sm text-fg-2">
            No {tab === "mcp" ? "MCP servers" : "AI skills"} added yet. Click &quot;Add MCP / Skill&quot; to attach one to your conversations.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {shown.map((item) => (
              <div key={item.id} className="flex flex-col justify-between gap-4 rounded-card border border-line bg-card p-5">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-fg">{item.name}</h2>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                        item.enabled ? "bg-[#1A2B24] text-success" : "bg-panel text-fg-muted",
                      )}
                    >
                      {item.enabled ? "Connected" : "Disconnected"}
                    </span>
                  </div>
                  {item.description && <p className="text-xs text-fg-2">{item.description}</p>}
                </div>

                <div className="flex items-center justify-between border-t border-line pt-3">
                  <button
                    type="button"
                    onClick={() => void toggleItem(item)}
                    className="rounded-lg border border-line-control bg-control px-3 py-1.5 text-xs font-medium text-fg hover:bg-[#3D3D3D]"
                  >
                    {item.enabled ? "Disable" : "Enable"}
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeItem(item.id)}
                    aria-label="Delete customization"
                    className="rounded-lg p-1.5 text-fg-muted hover:bg-control hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {adding && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-custom-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-dimmed/85 p-4"
          >
            <form
              onSubmit={createItem}
              className="w-full max-w-md space-y-4 rounded-card border border-line-elevated bg-elevated p-6 shadow-float"
            >
              <h2 id="add-custom-title" className="font-display text-2xl text-fg">
                Add MCP / Skill
              </h2>
              {err && <p className="text-xs text-danger">{err}</p>}

              <div className="grid grid-cols-2 gap-2">
                {(["mcp", "skill"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKind(k)}
                    className={cn(
                      "h-10 rounded-field border text-xs font-semibold uppercase",
                      kind === k ? "border-accent bg-[#1B3244] text-fg" : "border-line bg-card text-fg-2",
                    )}
                  >
                    {k}
                  </button>
                ))}
              </div>

              <div className="space-y-1">
                <label htmlFor="custom-name" className="block text-xs font-medium text-fg-2">
                  Name
                </label>
                <Input
                  id="custom-name"
                  placeholder="e.g. github-mcp or code-review"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="custom-desc" className="block text-xs font-medium text-fg-2">
                  Description
                </label>
                <Input
                  id="custom-desc"
                  placeholder="Short description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="custom-payload" className="block text-xs font-medium text-fg-2">
                  {kind === "mcp" ? "MCP JSON Config" : "SKILL.md Instructions"}
                </label>
                <textarea
                  id="custom-payload"
                  rows={4}
                  value={payload}
                  onChange={(e) => setPayload(e.target.value)}
                  placeholder={kind === "mcp" ? '{"url": "https://mcp.example.com"}' : "# SKILL.md instructions..."}
                  className="w-full rounded-field border border-line bg-code p-3 font-mono text-xs text-fg placeholder:text-fg-placeholder focus:border-accent focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" onClick={() => setAdding(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={busy}>
                  {busy ? "Saving..." : "Save"}
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
