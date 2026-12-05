"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { HighlighterCore } from "shiki/core";

let hlPromise: Promise<HighlighterCore> | null = null;

function getHighlighter() {
  if (!hlPromise) {
    hlPromise = (async () => {
      const [{ createHighlighterCore }, { createJavaScriptRegexEngine }] = await Promise.all([
        import("shiki/core"),
        import("shiki/engine/javascript"),
      ]);
      return createHighlighterCore({
        themes: [import("@shikijs/themes/github-dark-default")],
        langs: [
          import("@shikijs/langs/typescript"),
          import("@shikijs/langs/javascript"),
          import("@shikijs/langs/tsx"),
          import("@shikijs/langs/jsx"),
          import("@shikijs/langs/json"),
          import("@shikijs/langs/bash"),
          import("@shikijs/langs/python"),
          import("@shikijs/langs/sql"),
          import("@shikijs/langs/html"),
          import("@shikijs/langs/css"),
          import("@shikijs/langs/markdown"),
          import("@shikijs/langs/yaml"),
        ],
        engine: createJavaScriptRegexEngine(),
      });
    })();
  }
  return hlPromise;
}

const LANG_ALIAS: Record<string, string> = {
  ts: "typescript",
  js: "javascript",
  py: "python",
  sh: "bash",
  shell: "bash",
  zsh: "bash",
  yml: "yaml",
  md: "markdown",
};

function CodeBlock({ className, children }: { className?: string; children?: React.ReactNode }) {
  const code = String(children ?? "").replace(/\n$/, "");
  const rawLang = (/language-([\w-]+)/.exec(className ?? "")?.[1] || "text").toLowerCase();
  const lang = LANG_ALIAS[rawLang] ?? rawLang;
  const [html, setHtml] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    getHighlighter()
      .then((hl) => {
        const loaded = hl.getLoadedLanguages();
        const safeLang = loaded.includes(lang) ? lang : "text";
        const out = hl.codeToHtml(code, { lang: safeLang, theme: "github-dark-default" });
        if (alive) setHtml(out);
      })
      .catch(() => alive && setHtml(null));
    return () => {
      alive = false;
    };
  }, [code, lang]);

  return (
    <div className="my-3 overflow-hidden rounded-field border border-line bg-code">
      <div className="flex items-center justify-between border-b border-line bg-panel px-3.5 py-2 text-xs text-fg-2">
        <span className="font-mono">{rawLang}</span>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="focus-ring inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs text-fg-2 hover:bg-control hover:text-fg"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      {html ? (
        <div className="zero-shiki" dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <pre className="overflow-x-auto p-3.5 font-mono text-[13px] leading-relaxed text-[#E5E5E5]">
          <code>{code}</code>
        </pre>
      )}
    </div>
  );
}

export function MarkdownBody({ content, streaming }: { content: string; streaming?: boolean }) {
  return (
    <div className="prose prose-invert max-w-none text-[15px] leading-[1.6] text-fg [&>p]:my-2.5 [&>ul]:my-2 [&>ul]:list-disc [&>ul]:pl-5 [&>ol]:my-2 [&>ol]:list-decimal [&>ol]:pl-5">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code({ className, children, ...props }) {
            const raw = String(children ?? "");
            const isBlock = Boolean(className) || raw.includes("\n");
            if (!isBlock) {
              return (
                <code {...props} className="rounded bg-panel px-1.5 py-0.5 font-mono text-[13px] text-[#6CB9ED]">
                  {children}
                </code>
              );
            }
            return <CodeBlock className={className}>{children}</CodeBlock>;
          },
        }}
      >
        {content}
      </ReactMarkdown>
      {streaming && (
        <span aria-hidden="true" className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-accent align-middle" />
      )}
    </div>
  );
}
