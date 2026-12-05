import type { ButtonHTMLAttributes, InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Button({
  variant = "primary",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
}) {
  return (
    <button
      {...props}
      className={cn(
        "focus-ring inline-flex min-h-[44px] items-center justify-center gap-2 rounded-field px-4 text-sm font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45",
        variant === "primary" && "bg-accent text-fg hover:bg-accent-hover active:bg-[#2C76AA]",
        variant === "secondary" &&
          "border border-line-control bg-control text-fg hover:border-[#555555] hover:bg-[#3D3D3D] active:bg-[#2F2F2F]",
        variant === "ghost" && "text-fg-2 hover:bg-control hover:text-fg",
        className,
      )}
    />
  );
}

export function Input({
  error,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { error?: boolean }) {
  return (
    <input
      {...props}
      className={cn(
        "h-11 w-full rounded-field border bg-[#1E1E1E] px-3.5 text-sm text-fg placeholder:text-fg-placeholder focus:outline-none focus:ring-2",
        error
          ? "border-danger focus:border-danger focus:ring-danger/30"
          : "border-line hover:border-[#4A4A4A] focus:border-accent focus:ring-accent/35",
        className,
      )}
    />
  );
}
