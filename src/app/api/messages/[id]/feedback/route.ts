import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { chatDb, messages, threads } from "@/db/chat";
import { ensureChatSchema } from "@/db/ensure-schema";
import { json, parseUuid, requireUser } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

const schema = z.object({ feedback: z.enum(["up", "down"]).nullable() }).strict();

export async function PATCH(req: Request, { params }: Ctx) {
  const { user, res } = await requireUser();
  if (res) return res;
  const id = parseUuid((await params).id);
  if (!id) return json({ error: "Invalid message id" }, 400);

  const body = schema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return json({ error: "Invalid body" }, 400);

  await ensureChatSchema();
  const db = chatDb();
  const [row] = await db
    .select({ id: messages.id, feedback: messages.feedback })
    .from(messages)
    .innerJoin(threads, eq(threads.id, messages.threadId))
    .where(and(eq(messages.id, id), eq(threads.userId, user.id)))
    .limit(1);
  if (!row) return json({ error: "Not found" }, 404);

  const next = row.feedback === body.data.feedback ? null : body.data.feedback;
  await db.update(messages).set({ feedback: next }).where(eq(messages.id, id));
  return json({ feedback: next });
}
