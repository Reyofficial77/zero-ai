import { desc, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { chatDb, threads } from "@/db/chat";
import { ensureChatSchema } from "@/db/ensure-schema";
import { getUserId } from "@/lib/auth";
import { loadUser, quotaOf } from "@/lib/quota";
import type { ShellUser, SidebarThread } from "@/components/layout/sidebar";

export async function getShellContext(): Promise<{
  user: ShellUser;
  quota: ReturnType<typeof quotaOf>;
  threads: SidebarThread[];
}> {
  const uid = await getUserId();
  if (!uid) redirect("/login");
  const user = await loadUser(uid);
  if (!user) redirect("/login");

  await ensureChatSchema();
  const list = await chatDb()
    .select({
      id: threads.id,
      title: threads.title,
      isPinned: threads.isPinned,
      activeModel: threads.activeModel,
      updatedAt: threads.updatedAt,
    })
    .from(threads)
    .where(eq(threads.userId, user.id))
    .orderBy(desc(threads.isPinned), desc(threads.updatedAt))
    .limit(100);

  return {
    user: { id: user.id, name: user.name, email: user.email, preferredModel: user.preferredModel },
    quota: quotaOf(user),
    threads: list.map((t) => ({ ...t, updatedAt: t.updatedAt.toISOString() })),
  };
}
