"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, RefreshCw, Share2, ThumbsDown, ThumbsUp } from "lucide-react";
import { ChatComposer } from "@/components/chat/composer";
import { MarkdownBody } from "@/components/chat/markdown-body";
import type { ShellUser, SidebarThread } from "@/components/layout/sidebar";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { BrandLogo } from "@/components/ui/icons";
import type { Attachment } from "@/db/chat-schema";
import { FALLBACK_MODEL, getModel } from "@/lib/constants";
import type { QuotaView } from "@/lib/quota";
import { cn, relativeReset } from "@/lib/utils";

export type ChatMsg = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  modelUsed?: string | null;
  feedback?: "up" | "down" | null;
  attachments?: Attachment[] | null;
};

export function ChatClient({
  user,
  quota: initialQuota,
  initialThreads,
  threadId: initialThreadId,
  initialTitle,
  initialModel,
  initialMessages,
}: {
  user: ShellUser;
  quota: QuotaView;
  initialThreads: SidebarThread[];
  threadId?: string;
  initialTitle?: string;
  initialModel?: string;
  initialMessages?: ChatMsg[];
}) {
  const router = useRouter();
  const [threadId, setThreadId] = useState<string | undefined>(initialThreadId);
  const [title, setTitle] = useState(initialTitle ?? "Zero AI");
  const [model, setModel] = useState(initialModel ?? user.preferredModel);
  const [messages, setMessages] = useState<ChatMsg[]>(initialMessages ?? []);
  const [quota, setQuota] = useState(initialQuota);
  const [streaming, setStreaming] = useState(false);
  const [errorBanner, setErrorBanner] = useState<{ message: string; fallbackModel?: string | null } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, streaming]);

  async function refreshQuota() {
    const res = await fetch("/api/user/preferences");
    if (res.ok) {
      const data = await res.json();
      setQuota(data.quota);
    }
  }

  async function selectModel(nextId: string) {
    setModel(nextId);
    if (threadId) {
      await fetch(`/api/threads/${threadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activeModel: nextId }),
      });
    } else {
      await fetch("/api/user/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferredModel: nextId }),
      });
    }
  }

  async function runStream(opts: {
    targetThread: string;
    text?: string;
    attachments?: Attachment[];
    regenerate?: boolean;
    overrideModel?: string;
  }) {
    setErrorBanner(null);
    setStreaming(true);
    const activeModel = opts.overrideModel ?? model;
    const tempAssistantId = `stream-${Date.now()}`;

    setMessages((prev) => {
      const base = opts.regenerate && prev[prev.length - 1]?.role === "assistant" ? prev.slice(0, -1) : [...prev];
      if (!opts.regenerate) {
        base.push({
          id: `u-${Date.now()}`,
          role: "user",
          content: opts.text ?? "",
          attachments: opts.attachments,
        });
      }
      base.push({ id: tempAssistantId, role: "assistant", content: "", modelUsed: activeModel });
      return base;
    });

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          threadId: opts.targetThread,
          content: opts.text ?? "",
          model: activeModel,
          regenerate: opts.regenerate,
          attachments: opts.attachments,
        }),
      });

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        setErrorBanner({ message: data.error ?? "Request failed", fallbackModel: FALLBACK_MODEL });
        setMessages((prev) => prev.filter((m) => m.id !== tempAssistantId || m.content.length > 0));
        return;
      }

      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const frames = buf.split("\n\n");
        buf = frames.pop() ?? "";

        for (const frame of frames) {
          const ev = frame.match(/^event:\s*(.+)$/m)?.[1];
          const raw = frame.match(/^data:\s*(.+)$/m)?.[1];
          if (!ev || !raw) continue;
          const payload = JSON.parse(raw);

          if (ev === "chunk") {
            setMessages((prev) =>
              prev.map((m) => (m.id === tempAssistantId ? { ...m, content: m.content + payload.text } : m)),
            );
          } else if (ev === "done") {
            if (payload.title) setTitle(payload.title);
            if (payload.messageId) {
              setMessages((prev) => prev.map((m) => (m.id === tempAssistantId ? { ...m, id: payload.messageId } : m)));
            }
          } else if (ev === "error") {
            setErrorBanner({ message: payload.message, fallbackModel: payload.fallbackModel });
            if (payload.messageId) {
              setMessages((prev) => prev.map((m) => (m.id === tempAssistantId ? { ...m, id: payload.messageId } : m)));
            }
          }
        }
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setErrorBanner({ message: "Connection interrupted. Retry or switch to Gemini 3.8 Flash.", fallbackModel: FALLBACK_MODEL });
      }
    } finally {
      abortRef.current = null;
      setStreaming(false);
      await refreshQuota();
      router.refresh();
    }
  }

  async function handleSend(text: string, attachments: Attachment[]) {
    let tid = threadId;
    if (!tid) {
      const res = await fetch("/api/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model }),
      });
      if (!res.ok) return setErrorBanner({ message: "Could not start thread" });
      const data = await res.json();
      tid = data.thread.id as string;
      setThreadId(tid);
      window.history.replaceState(null, "", `/chat/${tid}`);
    }
    await runStream({ targetThread: tid, text, attachments });
  }

  async function sendFeedback(id: string, val: "up" | "down") {
    const res = await fetch(`/api/messages/${id}/feedback`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ feedback: val }),
    });
    if (res.ok) {
      const data = await res.json();
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, feedback: data.feedback } : m)));
    }
  }

  async function shareThread() {
    if (!threadId) return;
    const res = await fetch(`/api/threads/${threadId}/share`, { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      await navigator.clipboard.writeText(data.url);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    }
  }

  const mInfo = getModel(model);
  const mobileSub = quota.exhausted ? (
    <span className="text-warning">
      0 / {quota.creditLimit} Credits · Resets in {relativeReset(quota.resetAt)}
    </span>
  ) : threadId ? (
    `${mInfo.name} · ${mInfo.effort}`
  ) : undefined;

  return (
    <WorkspaceShell
      user={user}
      quota={quota}
      initialThreads={initialThreads}
      title={threadId ? title : "Zero AI"}
      mobileSubtitle={mobileSub}
      headerRight={
        threadId ? (
          <button
            type="button"
            onClick={() => void shareThread()}
            className="focus-ring hidden items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-1.5 text-xs font-medium text-fg hover:bg-control sm:inline-flex"
          >
            {shareCopied ? <Check className="h-3.5 w-3.5 text-success" /> : <Share2 className="h-3.5 w-3.5" />}
            {shareCopied ? "Link Copied" : "Share"}
          </button>
        ) : undefined
      }
    >
      {messages.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
          <div className="mx-auto flex max-w-xl flex-col items-center space-y-5">
            <BrandLogo className="h-10 w-10 text-fg" />
            <h1 className="font-display text-[26px] leading-tight text-fg sm:text-[34px]">
              What would you like to do right now?
            </h1>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto px-4 py-6" aria-live="polite">
          <div className="mx-auto max-w-[820px] space-y-6">
            {messages.map((m, idx) =>
              m.role === "user" ? (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-card border border-line bg-card px-4 py-3 text-sm leading-relaxed text-fg sm:max-w-[75%]">
                    <p className="whitespace-pre-wrap">{m.content}</p>
                    {m.attachments && m.attachments.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5 text-xs text-fg-2">
                        {m.attachments.map((a) => (
                          <span key={a.url} className="rounded bg-panel px-2 py-0.5">
                            {a.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* Sesuai design.figcraft: respons AI tampil langsung tanpa AI author row */
                <div key={m.id} className="space-y-2">
                  <MarkdownBody
                    content={m.content}
                    streaming={streaming && idx === messages.length - 1}
                  />
                  {!(streaming && idx === messages.length - 1) && m.content && !m.id.startsWith("stream-") && (
                    <div className="flex items-center gap-1 pt-1 text-fg-muted">
                      <button
                        type="button"
                        aria-label="Copy response"
                        onClick={() => {
                          void navigator.clipboard.writeText(m.content);
                          setCopiedId(m.id);
                          setTimeout(() => setCopiedId(null), 1500);
                        }}
                        className="focus-ring rounded-lg p-1.5 hover:bg-control hover:text-fg"
                      >
                        {copiedId === m.id ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        type="button"
                        aria-label="Thumbs up"
                        onClick={() => void sendFeedback(m.id, "up")}
                        className={cn(
                          "focus-ring rounded-lg p-1.5 hover:bg-control hover:text-fg",
                          m.feedback === "up" && "text-accent",
                        )}
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Thumbs down"
                        onClick={() => void sendFeedback(m.id, "down")}
                        className={cn(
                          "focus-ring rounded-lg p-1.5 hover:bg-control hover:text-fg",
                          m.feedback === "down" && "text-danger",
                        )}
                      >
                        <ThumbsDown className="h-3.5 w-3.5" />
                      </button>
                      {idx === messages.length - 1 && threadId && (
                        <button
                          type="button"
                          aria-label="Regenerate response"
                          onClick={() => void runStream({ targetThread: threadId, regenerate: true })}
                          className="focus-ring rounded-lg p-1.5 hover:bg-control hover:text-fg"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ),
            )}

            {errorBanner && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-field border border-warning bg-[#2A241A] px-4 py-2.5 text-xs text-fg">
                <span>{errorBanner.message}</span>
                {errorBanner.fallbackModel && threadId && (
                  <button
                    type="button"
                    onClick={() => {
                      const fb = errorBanner.fallbackModel!;
                      void selectModel(fb);
                      void runStream({ targetThread: threadId, regenerate: true, overrideModel: fb });
                    }}
                    className="rounded-lg bg-accent px-3 py-1 font-semibold text-fg hover:bg-accent-hover"
                  >
                    Switch to Gemini 3.8 Flash
                  </button>
                )}
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        </div>
      )}

      <ChatComposer
        plan={quota.plan}
        model={model}
        onModelChange={(id) => void selectModel(id)}
        exhausted={quota.exhausted}
        resetAt={quota.resetAt}
        streaming={streaming}
        placeholder={messages.length ? "Ask a follow-up..." : "Ask anything..."}
        onSend={handleSend}
        onStop={() => abortRef.current?.abort()}
      />
    </WorkspaceShell>
  );
}
