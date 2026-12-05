import type { ReactNode } from "react";
import { Cpu, ShieldCheck, Zap } from "lucide-react";
import { BrandLogo } from "@/components/ui/icons";

const HIGHLIGHTS = [
  {
    icon: Zap,
    title: "Real-Time Streaming & Multi-Model",
    body: "Switch effortlessly across Gemini 4 Carbon, Argon, Neon, Hydrogen, and Flash models.",
  },
  {
    icon: Cpu,
    title: "150 Daily AI Credits (Resets Daily)",
    body: "Every account starts with 25,000 daily tokens displayed clearly as 150 AI Credits.",
  },
  {
    icon: ShieldCheck,
    title: "Encrypted & Synchronized",
    body: "Semantic chat search via pgvector and isolated account sessions across desktop and mobile.",
  },
];

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh w-full bg-app lg:grid lg:grid-cols-[840fr_1080fr]">
      <aside className="flex flex-col justify-between border-b border-line bg-panel px-6 py-8 lg:border-b-0 lg:border-r lg:px-14 lg:py-12">
        <div className="flex items-center gap-3">
          <BrandLogo className="h-8 w-8 text-fg" />
          <span className="font-display text-2xl text-fg">Zero AI</span>
        </div>

        <div className="my-8 max-w-xl space-y-6 lg:my-0">
          <div className="space-y-3">
            <h1 className="font-display text-[32px] leading-[1.15] text-fg lg:text-[48px]">
              Think deeper, build faster.
            </h1>
            <p className="text-base leading-relaxed text-fg-2">
              A calm editorial workspace for reasoning, structured synthesis, and production code.
            </p>
          </div>

          <div className="hidden space-y-3 lg:block">
            {HIGHLIGHTS.map((item) => (
              <div key={item.title} className="flex items-start gap-3.5 rounded-card border border-line bg-card p-4">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-field bg-control text-accent">
                  <item.icon className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-fg">{item.title}</h2>
                  <p className="mt-0.5 text-[13px] leading-snug text-fg-2">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="hidden text-xs text-fg-placeholder lg:block">Zero Production · Built for focused work</p>
      </aside>

      <main className="flex items-center justify-center bg-app px-4 py-10 sm:px-8">{children}</main>
    </div>
  );
}
