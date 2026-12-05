import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { authDb, customizations } from "@/db/auth";
import { json, requireUser } from "@/lib/api";

export async function GET() {
  const { user, res } = await requireUser();
  if (res) return res;
  const rows = await authDb()
    .select()
    .from(customizations)
    .where(eq(customizations.userId, user.id))
    .orderBy(desc(customizations.createdAt));
  return json({ items: rows });
}

const createSchema = z
  .object({
    kind: z.enum(["mcp", "skill"]),
    name: z.string().trim().min(2).max(60),
    description: z.string().trim().max(240).optional(),
    config: z.record(z.unknown()).optional(),
    content: z.string().max(12000).optional(),
  })
  .strict();

export async function POST(req: Request) {
  const { user, res } = await requireUser();
  if (res) return res;
  const body = createSchema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return json({ error: body.error.issues[0].message }, 400);
  const [item] = await authDb()
    .insert(customizations)
    .values({
      userId: user.id,
      kind: body.data.kind,
      name: body.data.name,
      description: body.data.description ?? null,
      config: body.data.config ?? {},
      content: body.data.content ?? null,
      enabled: true,
    })
    .returning();
  return json({ item }, 201);
}

const patchSchema = z.object({ id: z.string().uuid(), enabled: z.boolean() }).strict();

export async function PATCH(req: Request) {
  const { user, res } = await requireUser();
  if (res) return res;
  const body = patchSchema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return json({ error: "Invalid body" }, 400);
  const [item] = await authDb()
    .update(customizations)
    .set({ enabled: body.data.enabled })
    .where(and(eq(customizations.id, body.data.id), eq(customizations.userId, user.id)))
    .returning();
  if (!item) return json({ error: "Not found" }, 404);
  return json({ item });
}

export async function DELETE(req: Request) {
  const { user, res } = await requireUser();
  if (res) return res;
  const rawId = new URL(req.url).searchParams.get("id");
  const parsedId = z.string().uuid().safeParse(rawId);
  if (!parsedId.success) return json({ error: "Invalid customization id" }, 400);
  await authDb()
    .delete(customizations)
    .where(and(eq(customizations.id, parsedId.data), eq(customizations.userId, user.id)));
  return json({ ok: true });
}
