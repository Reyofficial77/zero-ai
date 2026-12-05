import type { ReactNode } from "react";
import { Code2, ShieldCheck, Zap } from "lucide-react";
import { BrandLogo } from "@/components/ui/icons";

type AuthVariant = "login" | "signup" | "recovery";

const SHOWCASE: Record<
  AuthVariant,
  {
    pill: string;
    headline: string;
    subtitle: string;
    highlights: { icon: typeof Zap; title: string; body: string }[];
  }
> = {
  login: {
    pill: "Powered by Gemini 4 & 3.8 Flash",
    headline: "Think deeper, build faster.",
    subtitle:
      "One workspace for chat, reasoning, and code, with instant switching across Gemini 4 Carbon, Argon, Neon, Hydrogen, and Flash models.",
    highlights: [
      {
        icon: Zap,
        title: "Multi-Model Gemini 4 Suite",
        body: "Switch thinking levels from Low to High in one click",
      },
      {
        icon: Code2,
        title: "Dedicated Code Workspace",
        body: "Refactor, debug, and ship directly from your chats",
      },
      {
        icon: ShieldCheck,
        title: "Private & Synced Threads",
        body: "Pick up any conversation across desktop and mobile",
      },
    ],
  },
  signup: {
    pill: "Free plan · 150 AI Credits reset daily",
    headline: "Create your Zero AI workspace.",
    subtitle:
      "Start free with 150 daily AI credits on Gemini 4 Hydrogen and 3.8 Flash. Upgrade anytime to unlock Code and Flagship Gemini 4 Carbon.",
    highlights: [
      {
        icon: Zap,
        title: "Instant Access to Gemini 3.6 - 4.0",
        body: "No credit card required to start chatting",
      },
      {
        icon: Code2,
        title: "Organized Chat and Work Spaces",
        body: "Filter, search, and organize threads in one sidebar",
      },
      {
        icon: ShieldCheck,
        title: "Enterprise-Grade Privacy",
        body: "Your prompts and code remain strictly yours",
      },
    ],
  },
  recovery: {
    pill: "Powered by Gemini 4 & 3.8 Flash",
    headline: "Think deeper, build faster.",
    subtitle:
      "One workspace for chat, reasoning, and code, with instant switching across Gemini 4 Carbon, Argon, Neon, Hydrogen, and Flash models.",
    highlights: [
      {
        icon: Zap,
        title: "Multi-Model Gemini 4 Suite",
        body: "Switch thinking levels from Low to High in one click",
      },
      {
        icon: Code2,
        title: "Dedicated Code Workspace",
        body: "Refactor, debug, and ship directly from your chats",
      },
      {
        icon: ShieldCheck,
        title: "Private & Synced Threads",
        body: "Continue your work seamlessly across desktop and mobile",
      },
    ],
  },
};

export function AuthShell({
  variant = "login",
  mobileTitle,
  mobileSubtitle,
  mobileFooter,
  children,
}: {
  variant?: AuthVariant;
  mobileTitle?: string;
  mobileSubtitle?: string;
  mobileFooter?: ReactNode;
  children: ReactNode;
}) {
  const copy = SHOWCASE[variant];

  return (
    <div className="min-h-dvh w-full bg-app lg:grid lg:grid-cols-[840fr_1080fr]">
      {/* Desktop Left Brand Showcase (#242424) - disembunyikan di mobile sesuai Mobile screens #415/#488 */}
      <aside className="hidden lg:flex lg:flex-col lg:justify-between lg:border-r lg:border-line lg:bg-panel lg:px-14 lg:py-10">
        <div className="flex items-center gap-3">
          <BrandLogo className="h-7 w-7 text-fg" />
          <span className="font-display text-[22px] text-fg">Zero AI</span>
        </div>

        <div className="my-auto max-w-[460px] space-y-5 py-8">
          <span className="inline-flex rounded-full border border-line bg-[#2B2B2B] px-3 py-1 text-xs text-fg-2">
            {copy.pill}
          </span>

          <div className="space-y-3">
            <h1 className="font-display text-[44px] leading-[1.12] text-fg">{copy.headline}</h1>
            <p className="text-[15px] leading-relaxed text-fg-2">{copy.subtitle}</p>
          </div>

          <div className="space-y-4 rounded-card border border-line bg-card p-5">
            {copy.highlights.map((item) => (
              <div key={item.title} className="flex items-start gap-3.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-panel text-accent">
                  <item.icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-[13px] font-semibold text-fg">{item.title}</h2>
                  <p className="mt-0.5 text-xs leading-snug text-fg-2">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-fg-placeholder">© 2026 Zero Production · Privacy Policy · Terms of Service</p>
      </aside>

      {/* Right Form Panel / Mobile Single-Column (#1E1E1E) */}
      <main className="flex min-h-dvh flex-col items-center justify-center bg-app px-5 py-8 sm:px-8">
        {mobileTitle && (
          <div className="mb-6 flex flex-col items-center text-center lg:hidden">
            <div className="flex items-center gap-2.5">
              <BrandLogo className="h-7 w-7 text-fg" />
              <span className="font-display text-[22px] text-fg">Zero AI</span>
            </div>
            <h1 className="mt-3 font-display text-[28px] leading-tight text-fg">{mobileTitle}</h1>
            {mobileSubtitle && <p className="mt-1.5 text-[13px] text-fg-muted">{mobileSubtitle}</p>}
          </div>
        )}

        {children}

        {mobileFooter && <div className="mt-6 text-center text-[13px] text-fg-muted lg:hidden">{mobileFooter}</div>}
      </main>
    </div>
  );
}
