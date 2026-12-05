"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowUp, FileText, Paperclip, Square, X } from "lucide-react";
import { ModelPicker } from "@/components/chat/model-picker";
import type { Attachment } from "@/db/chat-schema";
import type { PlanId } from "@/lib/constants";
import { cn, relativeReset } from "@/lib/utils";

export function ChatComposer({
  plan,
  model,
  onModelChange,
  exhausted,
  resetAt,
  streaming,
  placeholder = "Ask anything...",
  onSend,
  onStop,
}: {
  plan: PlanId;
  model: string;
  onModelChange: (id: string) => void;
  exhausted: boolean;
  resetAt: string;
  streaming: boolean;
  placeholder?: string;
  onSend: (text: string, attachments: Attachment[]) => Promise<void>;
  onStop: () => void;
}) {
  const [text, setText] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const canSend = !exhausted && !streaming && !uploading && (text.trim().length > 0 || attachments.length > 0);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setUploadErr(null);
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/uploads", { method: "POST", body: fd });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error ?? "Upload failed");
        setAttachments((prev) => [...prev, data.attachment]);
      }
    } catch (e) {
      setUploadErr((e as Error).message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function submit() {
    if (!canSend) return;
    const msg = text;
    const files = attachments;
    setText("");
    setAttachments([]);
    await onSend(msg, files);
  }

  return (
    <div className="mx-auto w-full max-w-[820px] space-y-2.5 px-4 pb-5 pt-2">
      {exhausted && (
        <div className="flex flex-col gap-3 rounded-field border border-warning bg-[#2A241A] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-xs">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <div>
              <p className="font-semibold text-fg">You&apos;ve reached your daily limit of 150 AI Credits</p>
              <p className="text-fg-2">
                Free credits reset daily at 00:00 UTC (in {relativeReset(resetAt)}). Upgrade to Pro for 1,000 credits/day.
              </p>
            </div>
          </div>
          <Link
            href="/pricing"
            className="focus-ring inline-flex min-h-[36px] shrink-0 items-center justify-center rounded-lg bg-accent px-3.5 text-xs font-semibold text-fg hover:bg-accent-hover"
          >
            Upgrade Plan -&gt;
          </Link>
        </div>
      )}

      {uploadErr && <p className="text-xs text-danger">{uploadErr}</p>}

      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {attachments.map((a, idx) => (
            <span
              key={a.url}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-control px-2.5 py-1 text-xs text-fg"
            >
              <FileText className="h-3.5 w-3.5 text-accent" />
              <span className="max-w-[160px] truncate">{a.name}</span>
              <button
                type="button"
                aria-label="Remove attachment"
                onClick={() => setAttachments((p) => p.filter((_, i) => i !== idx))}
                className="text-fg-muted hover:text-fg"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div
        className={cn(
          "rounded-composer border px-4 py-3 transition",
          exhausted ? "border-line bg-panel opacity-45" : "border-line bg-card focus-within:border-accent",
        )}
      >
        <textarea
          rows={2}
          disabled={exhausted}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void submit();
            }
          }}
          placeholder={exhausted ? "Daily AI credits used up. Resets at 00:00 UTC..." : placeholder}
          className="w-full resize-none bg-transparent font-composer text-base text-fg placeholder:text-fg-placeholder focus:outline-none sm:text-[20px]"
        />

        <div className="mt-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              multiple
              accept="image/*,text/*,.pdf,.json,.ts,.tsx,.js,.md"
              className="hidden"
              onChange={(e) => void onFiles(e.target.files)}
            />
            <button
              type="button"
              disabled={exhausted || uploading}
              onClick={() => fileRef.current?.click()}
              aria-label="Attach file"
              className="focus-ring flex h-9 w-9 items-center justify-center rounded-full border border-line bg-control text-fg-2 hover:text-fg disabled:cursor-not-allowed"
            >
              <Paperclip className="h-4 w-4" />
            </button>
            <ModelPicker plan={plan} value={model} disabled={exhausted} onChange={onModelChange} />
          </div>

          {streaming ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop generating"
              className="focus-ring flex h-10 w-10 items-center justify-center rounded-full border border-line-control bg-control text-fg hover:border-danger hover:text-danger"
            >
              <Square className="h-4 w-4 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              disabled={!canSend}
              onClick={() => void submit()}
              aria-label="Send message"
              className="focus-ring flex h-10 w-10 items-center justify-center rounded-[21px] bg-accent text-fg transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
