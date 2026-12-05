import { desc, eq } from "drizzle-orm";
import { CustomizeClient } from "@/components/customize/customize-client";
import { authDb, customizations } from "@/db/auth";
import { getShellContext } from "@/lib/workspace";

export default async function CustomizePage() {
  const ctx = await getShellContext();
  const rows = await authDb()
    .select()
    .from(customizations)
    .where(eq(customizations.userId, ctx.user.id))
    .orderBy(desc(customizations.createdAt));

  return (
    <CustomizeClient
      user={ctx.user}
      quota={ctx.quota}
      threads={ctx.threads}
      initialItems={rows.map((r) => ({
        id: r.id,
        kind: r.kind,
        name: r.name,
        description: r.description,
        config: r.config,
        content: r.content,
        enabled: r.enabled,
      }))}
    />
  );
}
