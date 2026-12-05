import Link from "next/link";
import { ArrowRight, Code2, FolderGit2, Lock } from "lucide-react";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { getShellContext } from "@/lib/workspace";

export default async function CodeWorkspacePage() {
  const ctx = await getShellContext();
  const isFree = ctx.quota.plan === "free";

  return (
    <WorkspaceShell user={ctx.user} quota={ctx.quota} initialThreads={ctx.threads} title="Code Workspace">
      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-lg space-y-5 rounded-card border border-line bg-card p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-panel text-accent">
            {isFree ? <Lock className="h-5 w-5" /> : <Code2 className="h-5 w-5" />}
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-3xl text-fg">
              {isFree ? "Unlock Dedicated Code Workspace" : "Code Workspace Ready"}
            </h1>
            <p className="text-sm leading-relaxed text-fg-2">
              {isFree
                ? "Dedicated multi-file refactoring and structured code diffs are included in Pro ($7/mo) and Pro Max ($20/mo)."
                : "Your Pro tier is active. Start a coding chat thread or open a local project folder in the Desktop / Mobile app."}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            {isFree ? (
              <Link
                href="/pricing"
                className="focus-ring inline-flex min-h-[44px] items-center gap-2 rounded-field bg-accent px-5 text-sm font-semibold text-fg hover:bg-accent-hover"
              >
                Upgrade to Pro <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <Link
                href="/"
                className="focus-ring inline-flex min-h-[44px] items-center gap-2 rounded-field bg-accent px-5 text-sm font-semibold text-fg hover:bg-accent-hover"
              >
                Start Coding Thread <FolderGit2 className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}
