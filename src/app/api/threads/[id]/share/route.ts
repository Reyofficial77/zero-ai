import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { chatDb, threads } from "@/db/chat";
import { ensureChatSchema } from "@/db/ensure-schema";
import { json, parseUuid, requireUser } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const { user, res } = await requireUser();
  if (res) return res;
  const id = parseUuid((await params).id);
  if (!id) return json({ error: "Invalid thread id" }, 400);

  await ensureChatSchema();
  const db = chatDb();
  const [t] = await db.select().from(threads).where(and(eq(threads.id, id), eq(threads.userId, user.id))).limit(1);
  if (!t) return json({ error: "Not found" }, 404);
  const token = t.shareToken ?? randomBytes(16).toString("hex");
  if (!t.shareToken) await db.update(threads).set({ shareToken: token }).where(eq(threads.id, id));
  return json({ shareToken: token, url: `${new URL(req.url).origin}/share/${token}` });
}

export async function DELETE(_: Request, { params }: Ctx) {
  const { user, res } = await requireUser();
  if (res) return res;
  const id = parseUuid((await params).id);
  if (!id) return json({ error: "Invalid thread id" }, 400);

  await ensureChatSchema();
  const rows = await chatDb()
    .update(threads)
    .set({ shareToken: null })
    .where(and(eq(threads.id, id), eq(threads.userId, user.id)))
    .returning({ id: threads.id });
  if (rows.length === 0) return json({ error: "Not found" }, 404);
  return json({ ok: true });
}
