import Link from "next/link";
import { FolderGit2, MonitorSmartphone } from "lucide-react";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { getShellContext } from "@/lib/workspace";

export default async function LocalWorkspacePage() {
  const ctx = await getShellContext();

  return (
    <WorkspaceShell user={ctx.user} quota={ctx.quota} initialThreads={ctx.threads} title="Workspace (Project Folder)">
      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-xl space-y-5 rounded-card border border-line bg-card p-8">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 rounded-full border border-accent/50 bg-[#1B3244] px-3 py-1 text-xs font-semibold text-[#6CB9ED]">
              <MonitorSmartphone className="h-3.5 w-3.5" /> Desktop / Mobile App Only
            </span>
            <FolderGit2 className="h-5 w-5 text-fg-2" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-3xl text-fg">App-Only Feature</h1>
            <p className="text-sm leading-relaxed text-fg-2">
              Direct local project folder access (`Change Folder`, file tree browsing, and applying AI code edits directly on disk) runs exclusively inside the Zero AI Desktop &amp; Mobile applications.
            </p>
          </div>
          <Link
            href="/"
            className="focus-ring inline-flex min-h-[44px] items-center justify-center rounded-field border border-line-control bg-control px-4 text-sm font-semibold text-fg hover:bg-[#3D3D3D]"
          >
            Return to Web Chat
          </Link>
        </div>
      </div>
    </WorkspaceShell>
  );
}
