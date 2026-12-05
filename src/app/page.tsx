import { ChatClient } from "@/components/chat/chat-client";
import { getShellContext } from "@/lib/workspace";

export default async function ChatHomePage() {
  const ctx = await getShellContext();
  return <ChatClient user={ctx.user} quota={ctx.quota} initialThreads={ctx.threads} />;
}
