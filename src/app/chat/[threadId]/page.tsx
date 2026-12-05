import { and, asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ChatClient } from "@/components/chat/chat-client";
import { chatDb, messages, threads } from "@/db/chat";
import { getShellContext } from "@/lib/workspace";

export default async function ThreadPage({ params }: { params: Promise<{ threadId: string }> }) {
  const { threadId } = await params;
  const ctx = await getShellContext();
  const db = chatDb();

  const [thread] = await db
    .select()
    .from(threads)
    .where(and(eq(threads.id, threadId), eq(threads.userId, ctx.user.id)))
    .limit(1);
  if (!thread) notFound();

  const rows = await db
    .select({
      id: messages.id,
      role: messages.role,
      content: messages.content,
      modelUsed: messages.modelUsed,
      feedback: messages.feedback,
      attachments: messages.attachments,
    })
    .from(messages)
    .where(eq(messages.threadId, threadId))
    .orderBy(asc(messages.createdAt));

  return (
    <ChatClient
      user={ctx.user}
      quota={ctx.quota}
      initialThreads={ctx.threads}
      threadId={thread.id}
      initialTitle={thread.title}
      initialModel={thread.activeModel}
      initialMessages={rows}
    />
  );
}
