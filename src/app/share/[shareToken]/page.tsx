import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { MarkdownBody } from "@/components/chat/markdown-body";
import { BrandLogo } from "@/components/ui/icons";
import { chatDb, messages, threads } from "@/db/chat";
import { ensureChatSchema } from "@/db/ensure-schema";
import { getModel } from "@/lib/constants";

export default async function SharedThreadPage({ params }: { params: Promise<{ shareToken: string }> }) {
  const { shareToken } = await params;
  await ensureChatSchema();
  const db = chatDb();

  const [thread] = await db.select().from(threads).where(eq(threads.shareToken, shareToken)).limit(1);
  if (!thread) notFound();

  const rows = await db
    .select({ id: messages.id, role: messages.role, content: messages.content })
    .from(messages)
    .where(eq(messages.threadId, thread.id))
    .orderBy(asc(messages.createdAt));

  const mInfo = getModel(thread.activeModel);

  return (
    <div className="min-h-dvh bg-app text-fg">
      <header className="flex h-16 items-center justify-between border-b border-line px-4 sm:px-8">
        <div className="flex items-center gap-3">
          <BrandLogo className="h-6 w-6 text-fg" />
          <span className="font-display text-lg text-fg">Zero AI</span>
          <span className="rounded-full border border-line bg-panel px-2.5 py-0.5 text-xs text-fg-2">
            Shared · Read-only
          </span>
        </div>
        <Link
          href="/login"
          className="rounded-field bg-accent px-3.5 py-2 text-xs font-semibold text-fg hover:bg-accent-hover"
        >
          Open Zero AI
        </Link>
      </header>

      <main className="mx-auto max-w-[820px] space-y-6 px-4 py-8">
        <div className="border-b border-line pb-4">
          <h1 className="font-display text-2xl text-fg sm:text-3xl">{thread.title}</h1>
          <p className="mt-1 text-xs text-fg-muted">
            Model: {mInfo.name} · {mInfo.effort}
          </p>
        </div>

        <div className="space-y-6">
          {rows.map((m) =>
            m.role === "user" ? (
              <div key={m.id} className="flex justify-end">
                <div className="max-w-[80%] rounded-card border border-line bg-card px-4 py-3 text-sm text-fg">
                  <p className="whitespace-pre-wrap">{m.content}</p>
                </div>
              </div>
            ) : (
              <div key={m.id}>
                <MarkdownBody content={m.content} />
              </div>
            ),
          )}
        </div>
      </main>
    </div>
  );
}
