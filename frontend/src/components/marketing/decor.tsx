import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A single restrained ambient light source. Not a decorative blob: one wide,
 * low-opacity wash that implies depth without noise. Motion is subtle and
 * respects reduced-motion (the drift animation is disabled there).
 */
export function Orbs({ variant = "hero" }: { variant?: "hero" | "soft" | "cta" }) {
  const strength = variant === "cta" ? 0.05 : variant === "soft" ? 0.03 : 0.045;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div
        className="animate-drift absolute left-1/2 top-[-32%] h-[58rem] w-[58rem] -translate-x-1/2 rounded-full"
        style={{ background: `radial-gradient(circle at center, hsl(var(--accent) / ${strength}), transparent 62%)` }}
      />
    </div>
  );
}

/** Structure without noise: a faint, fading dot grid. */
export function DotGrid({ className }: { className?: string }) {
  return <div aria-hidden className={cn("dot-grid dot-grid-fade pointer-events-none absolute inset-0 -z-10", className)} />;
}

/** Small four-point sparkle motif used sparingly as an accent. */
export function Sparkle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("h-4 w-4 text-accent/70", className)} fill="currentColor" aria-hidden="true">
      <path d="M12 2.5c.7 5 1.9 6.2 6.9 6.9-5 .7-6.2 1.9-6.9 6.9-.7-5-1.9-6.2-6.9-6.9 5-.7 6.2-1.9 6.9-6.9Z" />
    </svg>
  );
}

/** A row of chevrons that advances on hover, echoing movement through the product. */
export function ArrowTrail({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("inline-flex items-center", className)}>
      {[0, 1, 2].map((i) => (
        <svg
          key={i}
          viewBox="0 0 12 12"
          className="h-2.5 w-2.5 text-current opacity-0 animate-nudge-x-loop"
          style={{ animationDelay: `${i * 0.18}s`, marginLeft: i === 0 ? 0 : -3 }}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m4 2 4 4-4 4" />
        </svg>
      ))}
    </span>
  );
}

/** Icon frame used across feature and step layouts. */
export function IconFrame({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-border bg-muted/50 text-accent",
        className,
      )}
    >
      {children}
    </span>
  );
}
