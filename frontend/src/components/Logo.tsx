export function Logo({ className = "", showWordmark = true }: { className?: string; showWordmark?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span className="relative inline-flex h-8 w-8 items-center justify-center rounded-[0.7rem] border border-accent/40 bg-accent/10">
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="8.4" stroke="hsl(var(--accent))" strokeWidth={1.5} opacity="0.55" />
          <path
            d="M10 13.6a2.9 2.9 0 0 0 4 0l1.9-1.9a2.9 2.9 0 0 0-4-4l-.7.7"
            stroke="hsl(var(--lavender))"
            strokeWidth={1.6}
            strokeLinecap="round"
          />
          <path
            d="M14 10.4a2.9 2.9 0 0 0-4 0l-1.9 1.9a2.9 2.9 0 0 0 4 4l.7-.7"
            stroke="hsl(var(--accent))"
            strokeWidth={1.6}
            strokeLinecap="round"
          />
        </svg>
      </span>
      {showWordmark && (
        <span className="font-display text-[1.05rem] font-semibold tracking-tight">
          Chained<span className="text-accent">Lens</span>
        </span>
      )}
    </span>
  );
}
