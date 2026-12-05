import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        app: "var(--bg-app)",
        dimmed: "var(--bg-dimmed)",
        panel: "var(--surface-panel)",
        elevated: "var(--surface-elevated)",
        card: "var(--surface-card)",
        control: "var(--surface-control)",
        line: "var(--border-subtle)",
        "line-elevated": "var(--border-elevated)",
        "line-control": "var(--border-control)",
        fg: "var(--text-primary)",
        "fg-2": "var(--text-secondary)",
        "fg-muted": "var(--text-muted)",
        "fg-placeholder": "var(--text-placeholder)",
        accent: "var(--accent-primary)",
        "accent-hover": "var(--accent-hover)",
        success: "var(--status-success)",
        danger: "var(--status-error)",
        warning: "var(--status-warning)",
        code: "#161616",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
        display: ["'Times New Roman'", "Georgia", "serif"],
        composer: ["Georgia", "'Times New Roman'", "serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      borderRadius: {
        composer: "32px",
        card: "20px",
        field: "12px",
      },
      boxShadow: {
        float: "0 16px 40px rgba(0, 0, 0, 0.45)",
      },
    },
  },
  plugins: [],
};

export default config;
