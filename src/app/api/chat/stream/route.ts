import { and, asc, desc, eq } from "drizzle-orm";
import type { Content, Part } from "@google/genai";
import { z } from "zod";
import { authDb, customizations } from "@/db/auth";
import { chatDb, messages, threads, type Attachment } from "@/db/chat";
import { ensureChatSchema } from "@/db/ensure-schema";
import { json, requireUser } from "@/lib/api";
import { embed, gemini, generateTitle } from "@/lib/ai/gemini";
import { FALLBACK_MODEL, MAX_OUTPUT_TOKENS, canUseModel, getModel } from "@/lib/constants";
import { addTokenUsage, quotaOf } from "@/lib/quota";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

const bodySchema = z.object({
  threadId: z.string().uuid(),
  content: z.string().max(32000).default(""),
  model: z.string().optional(),
  regenerate: z.boolean().optional(),
  attachments: z
    .array(z.object({ url: z.string().url(), name: z.string(), contentType: z.string(), size: z.number() }))
    .max(5)
    .optional(),
});

const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
const enc = new TextEncoder();
const sse = (event: string, data: unknown) => enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

function isAllowedAttachmentUrl(rawUrl: string, userId: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname.endsWith(".public.blob.vercel-storage.com") &&
      parsed.pathname.startsWith(`/uploads/${userId}/`)
    );
  } catch {
    return false;
  }
}

async function attachmentParts(list: Attachment[], userId: string): Promise<Part[]> {
  const parts: Part[] = [];
  for (const a of list) {
    if (!isAllowedAttachmentUrl(a.url, userId)) continue;
    try {
      const res = await fetch(a.url, { redirect: "error" });
      if (!res.ok) continue;
      const lenHeader = Number(res.headers.get("content-length") ?? "0");
      if (lenHeader > MAX_ATTACHMENT_BYTES) continue;

      const ab = await res.arrayBuffer();
      if (ab.byteLength > MAX_ATTACHMENT_BYTES) continue;

      if (a.contentType.startsWith("image/") || a.contentType === "application/pdf") {
        parts.push({
          inlineData: { mimeType: a.contentType, data: Buffer.from(ab).toString("base64") },
        });
      } else {
        const text = Buffer.from(ab).toString("utf-8").slice(0, 60_000);
        parts.push({ text: `File "${a.name}":\n\n${text}` });
      }
    } catch {
      /* lampiran yang gagal dimuat diabaikan */
    }
  }
  return parts;
}

function isRetryable(err: unknown): boolean {
  const msg = String((err as { message?: string })?.message ?? err);
  return /\b(429|503)\b|RESOURCE_EXHAUSTED|UNAVAILABLE|overloaded/i.test(msg);
}

export async function POST(req: Request) {
  const { user, res } = await requireUser();
  if (res) return res;

  const rl = await rateLimit(`chat:${user.id}`, 30, 60);
  if (!rl.ok) return json({ error: "Too many requests. Slow down for a moment.", code: "rate_limit" }, 429);

  const parsed = bodySchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return json({ error: "Invalid request" }, 400);
  const body = parsed.data;

  const quota = quotaOf(user);
  if (quota.exhausted) {
    return json({ error: "Daily AI credits used up", code: "quota", resetAt: quota.resetAt }, 429);
  }

  const model = getModel(body.model ?? user.preferredModel);
  if (!canUseModel(user.plan, model.id)) {
    return json({ error: `${model.name} requires the Pro plan`, code: "plan" }, 403);
  }

  await ensureChatSchema();
  const cdb = chatDb();
  const [thread] = await cdb
    .select()
    .from(threads)
    .where(and(eq(threads.id, body.threadId), eq(threads.userId, user.id)))
    .limit(1);
  if (!thread) return json({ error: "Thread not found" }, 404);

  const history = await cdb.select().from(messages).where(eq(messages.threadId, thread.id)).orderBy(asc(messages.createdAt));

  let prompt = body.content.trim();
  let prompAttachments = body.attachments ?? [];
  let userMessageId: string | null = null;

  if (body.regenerate) {
    // Buang jawaban asisten terakhir lalu jawab ulang prompt user terakhir.
    const last = history[history.length - 1];
    if (last?.role === "assistant") {
      await cdb.delete(messages).where(eq(messages.id, last.id));
      history.pop();
    }
    const lastUser = [...history].reverse().find((m) => m.role === "user");
    if (!lastUser) return json({ error: "Nothing to regenerate" }, 400);
    prompt = lastUser.content;
    prompAttachments = lastUser.attachments ?? [];
    history.splice(history.lastIndexOf(lastUser), 1);
    userMessageId = lastUser.id;
  } else {
    if (!prompt && prompAttachments.length === 0) return json({ error: "Message is empty" }, 400);
    const [u] = await cdb
      .insert(messages)
      .values({
        threadId: thread.id,
        role: "user",
        content: prompt,
        attachments: prompAttachments.length ? prompAttachments : null,
      })
      .returning({ id: messages.id });
    userMessageId = u.id;
  }

  const isFirstTurn = history.length === 0;

  const custom = await authDb()
    .select()
    .from(customizations)
    .where(and(eq(customizations.userId, user.id), eq(customizations.enabled, true)))
    .orderBy(desc(customizations.createdAt));
  const skills = custom.filter((c) => c.kind === "skill" && c.content);
  const mcps = custom.filter((c) => c.kind === "mcp");
  const system = [
    "You are Zero AI, a calm and precise assistant. Answer in the user's language. Use Markdown, and fenced code blocks with a language tag.",
    `Reasoning effort for this chat: ${model.effort}.`,
    ...skills.map((s) => `## Skill: ${s.name}\n${s.content}`),
    mcps.length ? `Connected MCP servers: ${mcps.map((m) => m.name).join(", ")}.` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  const contents: Content[] = history
    .filter((m) => m.role !== "system" && m.content)
    .map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
  contents.push({
    role: "user",
    parts: [...(await attachmentParts(prompAttachments, user.id)), { text: prompt || "(see attached file)" }],
  });

  const abort = new AbortController();
  req.signal.addEventListener("abort", () => abort.abort());

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        try {
          controller.enqueue(sse(event, data));
        } catch {
          /* klien sudah memutus koneksi */
        }
      };
      send("meta", { threadId: thread.id, userMessageId, model: model.id });

      let full = "";
      let tokens = 0;
      let failed: unknown = null;

      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const iter = await gemini().models.generateContentStream({
            model: model.id,
            contents,
            config: { systemInstruction: system, maxOutputTokens: MAX_OUTPUT_TOKENS, abortSignal: abort.signal },
          });
          for await (const chunk of iter) {
            const text = chunk.text ?? "";
            if (text) {
              full += text;
              send("chunk", { text });
            }
            if (chunk.usageMetadata?.totalTokenCount) tokens = chunk.usageMetadata.totalTokenCount;
          }
          failed = null;
          break;
        } catch (err) {
          failed = err;
          if (abort.signal.aborted) break;
          if (!isRetryable(err) || full) break;
          await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
        }
      }

      const aborted = abort.signal.aborted;
      if (!tokens) tokens = Math.ceil((prompt.length + full.length) / 4);

      let assistantId: string | null = null;
      if (full) {
        const [a] = await cdb
          .insert(messages)
          .values({
            threadId: thread.id,
            role: "assistant",
            content: full,
            modelUsed: model.id,
            thinkingLevel: model.effort,
            tokenCount: tokens,
          })
          .returning({ id: messages.id });
        assistantId = a.id;
      }
      await addTokenUsage(user.id, tokens);

      let title: string | undefined;
      if (isFirstTurn && full) {
        title = await generateTitle(prompt || "Attachment", FALLBACK_MODEL);
        await cdb.update(threads).set({ title, activeModel: model.id, updatedAt: new Date() }).where(eq(threads.id, thread.id));
      } else {
        await cdb.update(threads).set({ activeModel: model.id, updatedAt: new Date() }).where(eq(threads.id, thread.id));
      }

      if (failed && !aborted) {
        send("error", {
          code: isRetryable(failed) ? "upstream_busy" : "upstream_error",
          message: isRetryable(failed)
            ? `${model.name} is busy right now. Retry or switch to Gemini 3.8 Flash.`
            : "The model could not complete this response.",
          fallbackModel: model.id === FALLBACK_MODEL ? null : FALLBACK_MODEL,
          partial: !!full,
          messageId: assistantId,
        });
      } else {
        send("done", { messageId: assistantId, tokens, title, stopped: aborted });
      }
      controller.close();

      // Embedding untuk pencarian semantik, setelah respons selesai dialirkan.
      const rows = [
        userMessageId && prompt ? { id: userMessageId, text: prompt } : null,
        assistantId ? { id: assistantId, text: full } : null,
      ].filter(Boolean) as { id: string; text: string }[];
      for (const r of rows) {
        const v = await embed(r.text);
        if (v) await cdb.update(messages).set({ embedding: v }).where(eq(messages.id, r.id));
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
