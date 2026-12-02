import { Sparkle } from "@/components/marketing/decor";

/**
 * Decorative hero motif: an evidence chain converging into a lens.
 * Purely geometric so it never implies real, fabricated analytics.
 */
export function HeroVisual() {
  return (
    <div className="relative isolate">
      <div className="relative overflow-hidden rounded-3xl border border-border bg-card/60 p-6">
        <div className="dot-grid dot-grid-fade absolute inset-0" />

        <div className="relative flex items-center justify-between">
          <span className="rounded-md border border-border bg-background/50 px-3 py-1 text-[11px] font-medium tracking-wide text-muted-foreground">
            Evidence chain
          </span>
          <Sparkle className="h-4 w-4 text-muted-foreground/60" />
        </div>

        <svg viewBox="0 0 320 220" className="relative mt-4 w-full" role="img" aria-label="Illustration of contributions being chained into a single review surface">
          <defs>
            <linearGradient id="cl-line" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="hsl(var(--accent) / 0.6)" />
              <stop offset="100%" stopColor="hsl(var(--accent) / 0.14)" />
            </linearGradient>
          </defs>

          {/* connective threads from sources to the lens */}
          {[40, 80, 140, 180].map((y, index) => (
            <path
              key={y}
              d={`M56 ${y} C 130 ${y}, 150 110, 208 110`}
              fill="none"
              stroke="url(#cl-line)"
              strokeWidth={1.4}
              strokeDasharray={index % 2 ? "4 6" : undefined}
              className={index % 2 ? "animate-nudge-x" : undefined}
              style={index % 2 ? { animationDuration: `${2.4 + index * 0.3}s` } : undefined}
            />
          ))}

          {/* source nodes */}
          {[40, 80, 140, 180].map((y) => (
            <g key={y}>
              <rect x="30" y={y - 13} width="26" height="26" rx="8" fill="hsl(var(--card))" stroke="hsl(var(--border))" />
              <path
                d={`M37 ${y} l3.5 3.5 l7 -8`}
                fill="none"
                stroke="hsl(var(--accent))"
                strokeWidth={1.6}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          ))}

          {/* the lens */}
          <circle cx="232" cy="110" r="46" fill="hsl(var(--accent) / 0.06)" stroke="hsl(var(--accent) / 0.4)" strokeWidth={1.4} />
          <circle cx="232" cy="110" r="30" fill="none" stroke="hsl(var(--lavender) / 0.5)" strokeWidth={1.4} />
          <circle cx="232" cy="110" r="5" fill="hsl(var(--accent))" />
          <g className="animate-spin-slow" style={{ transformOrigin: "232px 110px" }}>
            <circle cx="232" cy="110" r="46" fill="none" stroke="hsl(var(--accent) / 0.6)" strokeWidth={1.6} strokeDasharray="2 14" strokeLinecap="round" />
          </g>
        </svg>

        <div className="relative mt-4 grid grid-cols-3 gap-2 text-[11px] text-muted-foreground">
          {["Commits", "Tasks", "Documents"].map((label) => (
            <div key={label} className="rounded-xl border border-border bg-background/40 px-3 py-2">
              <span className="block h-1.5 w-10 rounded-full bg-accent/50" />
              <span className="mt-2 block">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
