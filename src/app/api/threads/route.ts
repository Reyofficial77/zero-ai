import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { chatDb, threads } from "@/db/chat";
import { ensureChatSchema } from "@/db/ensure-schema";
import { json, requireUser } from "@/lib/api";
import { canUseModel, getModel } from "@/lib/constants";

export async function GET() {
  const { user, res } = await requireUser();
  if (res) return res;
  await ensureChatSchema();
  const rows = await chatDb()
    .select({
      id: threads.id,
      title: threads.title,
      isPinned: threads.isPinned,
      activeModel: threads.activeModel,
      mode: threads.mode,
      updatedAt: threads.updatedAt,
    })
    .from(threads)
    .where(eq(threads.userId, user.id))
    .orderBy(desc(threads.isPinned), desc(threads.updatedAt))
    .limit(200);
  return json({ threads: rows });
}

const createSchema = z.object({
  model: z.string().optional(),
  mode: z.enum(["chat", "search", "code"]).optional(),
});

export async function POST(req: Request) {
  const { user, res } = await requireUser();
  if (res) return res;
  await ensureChatSchema();
  const body = createSchema.safeParse(await req.json().catch(() => ({})));
  const wanted = body.success ? body.data.model : undefined;
  const model = wanted && canUseModel(user.plan, wanted) ? wanted : getModel(user.preferredModel).id;
  const [row] = await chatDb()
    .insert(threads)
    .values({ userId: user.id, activeModel: canUseModel(user.plan, model) ? model : "gemini-4-hydrogen" })
    .returning();
  return json({ thread: row }, 201);
}
