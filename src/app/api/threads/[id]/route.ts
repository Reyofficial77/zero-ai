import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { chatDb, messages, threads } from "@/db/chat";
import { ensureChatSchema } from "@/db/ensure-schema";
import { json, parseUuid, requireUser } from "@/lib/api";
import { canUseModel } from "@/lib/constants";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Ctx) {
  const { user, res } = await requireUser();
  if (res) return res;
  const id = parseUuid((await params).id);
  if (!id) return json({ error: "Invalid thread id" }, 400);

  await ensureChatSchema();
  const db = chatDb();
  const [thread] = await db.select().from(threads).where(and(eq(threads.id, id), eq(threads.userId, user.id))).limit(1);
  if (!thread) return json({ error: "Not found" }, 404);
  const rows = await db
    .select({
      id: messages.id,
      role: messages.role,
      content: messages.content,
      modelUsed: messages.modelUsed,
      feedback: messages.feedback,
      attachments: messages.attachments,
      createdAt: messages.createdAt,
    })
    .from(messages)
    .where(eq(messages.threadId, id))
    .orderBy(asc(messages.createdAt));
  return json({ thread, messages: rows });
}

const patchSchema = z
  .object({
    title: z.string().trim().min(1).max(80).optional(),
    isPinned: z.boolean().optional(),
    activeModel: z.string().optional(),
  })
  .strict();

export async function PATCH(req: Request, { params }: Ctx) {
  const { user, res } = await requireUser();
  if (res) return res;
  const id = parseUuid((await params).id);
  if (!id) return json({ error: "Invalid thread id" }, 400);

  const body = patchSchema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return json({ error: "Invalid body" }, 400);
  if (body.data.activeModel && !canUseModel(user.plan, body.data.activeModel)) {
    return json({ error: "This model requires the Pro plan" }, 403);
  }
  await ensureChatSchema();
  const [row] = await chatDb()
    .update(threads)
    .set({ ...body.data })
    .where(and(eq(threads.id, id), eq(threads.userId, user.id)))
    .returning();
  if (!row) return json({ error: "Not found" }, 404);
  return json({ thread: row });
}

export async function DELETE(_: Request, { params }: Ctx) {
  const { user, res } = await requireUser();
  if (res) return res;
  const id = parseUuid((await params).id);
  if (!id) return json({ error: "Invalid thread id" }, 400);

  await ensureChatSchema();
  const rows = await chatDb().delete(threads).where(and(eq(threads.id, id), eq(threads.userId, user.id))).returning({ id: threads.id });
  if (rows.length === 0) return json({ error: "Not found" }, 404);
  return json({ ok: true });
}
