import { and, cosineDistance, desc, eq, ilike, isNotNull, or } from "drizzle-orm";
import { chatDb, messages, threads } from "@/db/chat";
import { ensureChatSchema } from "@/db/ensure-schema";
import { json, requireUser } from "@/lib/api";
import { embed } from "@/lib/ai/gemini";
import { rateLimit } from "@/lib/rate-limit";

export async function GET(req: Request) {
  const { user, res } = await requireUser();
  if (res) return res;

  const rl = await rateLimit(`search:${user.id}`, 30, 60);
  if (!rl.ok) return json({ error: "Too many search requests" }, 429);

  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 200);
  if (!q) return json({ results: [] });

  await ensureChatSchema();
  const db = chatDb();
  const keywordRows = await db
    .select({
      threadId: threads.id,
      threadTitle: threads.title,
      messageId: messages.id,
      content: messages.content,
      createdAt: messages.createdAt,
    })
    .from(messages)
    .innerJoin(threads, eq(threads.id, messages.threadId))
    .where(and(eq(threads.userId, user.id), or(ilike(threads.title, `%${q}%`), ilike(messages.content, `%${q}%`))))
    .orderBy(desc(messages.createdAt))
    .limit(12);

  const vec = await embed(q);
  const semanticRows = vec
    ? await db
        .select({
          threadId: threads.id,
          threadTitle: threads.title,
          messageId: messages.id,
          content: messages.content,
          createdAt: messages.createdAt,
          distance: cosineDistance(messages.embedding, vec),
        })
        .from(messages)
        .innerJoin(threads, eq(threads.id, messages.threadId))
        .where(and(eq(threads.userId, user.id), isNotNull(messages.embedding)))
        .orderBy(cosineDistance(messages.embedding, vec))
        .limit(12)
    : [];

  const seen = new Set<string>();
  const results = [...keywordRows, ...semanticRows]
    .filter((r) => {
      const k = `${r.threadId}:${r.messageId}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 20)
    .map((r) => ({
      threadId: r.threadId,
      threadTitle: r.threadTitle,
      messageId: r.messageId,
      snippet: r.content.slice(0, 180),
      createdAt: r.createdAt,
    }));

  return json({ results });
}
