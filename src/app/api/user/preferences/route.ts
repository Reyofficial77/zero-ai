import { eq } from "drizzle-orm";
import { z } from "zod";
import { authDb, users } from "@/db/auth";
import { json, requireUser } from "@/lib/api";
import { canUseModel } from "@/lib/constants";
import { quotaOf } from "@/lib/quota";

export async function GET() {
  const { user, res } = await requireUser();
  if (res) return res;
  return json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      preferredModel: user.preferredModel,
      plan: user.plan,
      planExpiresAt: user.planExpiresAt,
    },
    quota: quotaOf(user),
  });
}

const patchSchema = z
  .object({
    preferredModel: z.string().optional(),
    name: z.string().trim().min(2).max(60).optional(),
  })
  .strict();

export async function PATCH(req: Request) {
  const { user, res } = await requireUser();
  if (res) return res;
  const body = patchSchema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return json({ error: "Invalid preferences" }, 400);

  if (body.data.preferredModel && !canUseModel(user.plan, body.data.preferredModel)) {
    return json({ error: "Pro plan required for this model" }, 403);
  }
  const [updated] = await authDb()
    .update(users)
    .set({ ...body.data, updatedAt: new Date() })
    .where(eq(users.id, user.id))
    .returning();
  return json({
    user: {
      id: updated.id,
      email: updated.email,
      name: updated.name,
      preferredModel: updated.preferredModel,
      plan: updated.plan,
    },
  });
}
