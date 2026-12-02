import type { ReactNode } from "react";
import { Sparkle } from "@/components/marketing/decor";
import { cn } from "@/lib/utils";

/**
 * Signature ChainedLens visuals.
 *
 * Each one communicates a real product concept (chained evidence, GitHub
 * activity, collaboration, scoring flow) using geometry alone. None of them
 * display numbers or measurements, so they can never be mistaken for live data.
 */

export function VisualFrame({
  label,
  caption,
  children,
  className,
}: {
  label: string;
  caption?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("relative isolate overflow-hidden rounded-3xl border border-border bg-card/50 p-6", className)}>
      <div className="dot-grid dot-grid-fade pointer-events-none absolute inset-0" />
      <div className="relative flex items-center justify-between">
        <span className="rounded-md border border-border bg-background/50 px-3 py-1 text-[11px] font-medium tracking-wide text-muted-foreground">
          {label}
        </span>
        <Sparkle className="h-4 w-4 text-muted-foreground/60" />
      </div>
      <div className="relative mt-5">{children}</div>
      {caption && <p className="relative mt-5 text-xs leading-relaxed text-muted-foreground">{caption}</p>}
    </div>
  );
}

function Grad({ id }: { id: string }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="hsl(var(--accent) / 0.7)" />
      <stop offset="100%" stopColor="hsl(var(--violet) / 0.2)" />
    </linearGradient>
  );
}

/** A project at the centre, contributors linked outward, activity as leaf nodes. */
export function ContributionGraphVisual() {
  const members = [
    { x: 62, y: 52 },
    { x: 282, y: 52 },
    { x: 62, y: 172 },
    { x: 282, y: 172 },
  ];
  return (
    <svg viewBox="0 0 344 224" className="w-full" role="img" aria-label="Contributors linked to a shared project record">
      <defs>
        <Grad id="cl-graph" />
      </defs>
      {members.map((m, index) => (
        <g key={`${m.x}-${m.y}`}>
          <path
            d={`M170 112 C ${(170 + m.x) / 2} 112, ${(170 + m.x) / 2} ${m.y}, ${m.x} ${m.y}`}
            fill="none"
            stroke="url(#cl-graph)"
            strokeWidth={1.3}
            strokeDasharray={index % 2 ? "4 6" : undefined}
            className={index % 2 ? "animate-dash-flow" : undefined}
          />
          <circle cx={m.x} cy={m.y} r={15} fill="hsl(var(--card))" stroke="hsl(var(--border-strong))" />
          <circle cx={m.x} cy={m.y} r={4.5} fill="hsl(var(--lavender) / 0.8)" />
          <circle cx={m.x > 170 ? m.x + 26 : m.x - 26} cy={m.y - 8} r={3.5} fill="hsl(var(--accent) / 0.7)" />
          <circle cx={m.x > 170 ? m.x + 26 : m.x - 26} cy={m.y + 8} r={3.5} fill="hsl(var(--accent) / 0.4)" />
        </g>
      ))}
      <circle cx="170" cy="112" r="30" fill="hsl(var(--accent) / 0.08)" stroke="hsl(var(--accent) / 0.45)" strokeWidth={1.4} />
      <circle cx="170" cy="112" r="7" fill="hsl(var(--accent))" />
      <circle cx="170" cy="112" r="44" fill="none" stroke="hsl(var(--accent) / 0.4)" strokeWidth={1.3} strokeDasharray="2 12" strokeLinecap="round" className="animate-spin-slow" style={{ transformOrigin: "170px 112px" }} />
    </svg>
  );
}

/** A branch with commits and merges: the shape of repository activity. */
export function ActivityTrailVisual() {
  const commits = [48, 96, 144, 200, 248, 296];
  return (
    <svg viewBox="0 0 344 200" className="w-full" role="img" aria-label="Repository branch with commits and a merged pull request">
      <defs>
        <Grad id="cl-trail" />
      </defs>
      <path d="M40 128 H304" fill="none" stroke="hsl(var(--border-strong))" strokeWidth={1.6} />
      <path
        d="M112 128 C 132 128, 132 62, 168 62 H 244 C 276 62, 276 128, 300 128"
        fill="none"
        stroke="url(#cl-trail)"
        strokeWidth={1.6}
        strokeDasharray="5 6"
        className="animate-dash-flow"
      />
      {commits.map((x, index) => (
        <g key={x}>
          <circle cx={x} cy={128} r={5.5} fill="hsl(var(--card))" stroke="hsl(var(--accent) / 0.55)" strokeWidth={1.5} />
          {index < 3 && (
            <path
              d={`M${x - 3.5} 128 l2.4 2.4 l4.6 -4.9`}
              fill="none"
              stroke="hsl(var(--accent))"
              strokeWidth={1.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </g>
      ))}
      <circle cx="168" cy="62" r={6} fill="hsl(var(--lavender))" />
      <circle cx="244" cy="62" r={6} fill="hsl(var(--card))" stroke="hsl(var(--lavender) / 0.7)" strokeWidth={1.5} />
      <rect x="150" y="34" width="112" height="20" rx="10" fill="hsl(var(--card))" stroke="hsl(var(--border))" />
      <rect x="160" y="41" width="52" height="6" rx="3" fill="hsl(var(--accent) / 0.5)" />
    </svg>
  );
}

/** Evidence sources chained into a single reviewable document. */
export function EvidenceVisual() {
  const rows = [46, 96, 146];
  return (
    <svg viewBox="0 0 344 224" className="w-full" role="img" aria-label="Evidence sources chained into one reviewable report">
      <defs>
        <Grad id="cl-evidence" />
      </defs>
      {rows.map((y, index) => (
        <g key={y}>
          <rect x="26" y={y} width="104" height="34" rx="10" fill="hsl(var(--card))" stroke="hsl(var(--border-strong))" />
          <circle cx="46" cy={y + 17} r="6" fill="hsl(var(--accent) / 0.35)" />
          <rect x="62" y={y + 11} width="54" height="5" rx="2.5" fill="hsl(var(--muted-foreground) / 0.45)" />
          <rect x="62" y={y + 20} width="34" height="4" rx="2" fill="hsl(var(--muted-foreground) / 0.28)" />
          <path
            d={`M130 ${y + 17} C 168 ${y + 17}, 168 112, 204 112`}
            fill="none"
            stroke="url(#cl-evidence)"
            strokeWidth={1.3}
            strokeDasharray={index === 1 ? undefined : "4 6"}
            className={index === 1 ? undefined : "animate-dash-flow"}
          />
        </g>
      ))}
      <rect x="204" y="42" width="112" height="140" rx="14" fill="hsl(var(--card))" stroke="hsl(var(--accent) / 0.4)" />
      <rect x="220" y="62" width="60" height="6" rx="3" fill="hsl(var(--accent) / 0.6)" />
      <rect x="220" y="80" width="80" height="4" rx="2" fill="hsl(var(--muted-foreground) / 0.35)" />
      <rect x="220" y="92" width="80" height="4" rx="2" fill="hsl(var(--muted-foreground) / 0.35)" />
      <rect x="220" y="104" width="52" height="4" rx="2" fill="hsl(var(--muted-foreground) / 0.35)" />
      <rect x="220" y="126" width="80" height="4" rx="2" fill="hsl(var(--muted-foreground) / 0.35)" />
      <rect x="220" y="138" width="64" height="4" rx="2" fill="hsl(var(--muted-foreground) / 0.35)" />
      <circle cx="296" cy="164" r="14" fill="hsl(var(--accent) / 0.12)" stroke="hsl(var(--accent) / 0.5)" />
      <path d="M290 164 l4 4 l8 -8.5" fill="none" stroke="hsl(var(--accent))" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** How separate signals combine into one explained indicator. */
export function FlowVisual() {
  const sources = [64, 130, 196, 262];
  const segments = [
    { w: 84, o: 0.55 },
    { w: 58, o: 0.42 },
    { w: 44, o: 0.34 },
    { w: 30, o: 0.26 },
  ];
  let offset = 40;
  return (
    <svg viewBox="0 0 344 224" className="w-full" role="img" aria-label="Signals combining through configurable weights into one explained indicator">
      <defs>
        <Grad id="cl-flow" />
      </defs>
      {sources.map((x, index) => (
        <g key={x}>
          <rect x={x - 24} y="30" width="48" height="30" rx="9" fill="hsl(var(--card))" stroke="hsl(var(--border-strong))" />
          <rect x={x - 14} y="42" width="28" height="5" rx="2.5" fill="hsl(var(--accent) / 0.4)" />
          <path d={`M${x} 60 C ${x} 84, 172 84, 172 104`} fill="none" stroke="url(#cl-flow)" strokeWidth={1.3} strokeDasharray="4 6" className={index % 2 ? "animate-dash-flow" : undefined} />
        </g>
      ))}
      <rect x="40" y="104" width="220" height="18" rx="9" fill="hsl(var(--muted) / 0.6)" stroke="hsl(var(--border))" />
      {segments.map((segment, index) => {
        const x = offset;
        offset += segment.w;
        return (
          <rect
            key={index}
            x={x}
            y="106"
            width={segment.w - 6}
            height="14"
            rx="7"
            fill="hsl(var(--accent))"
            opacity={segment.o}
          />
        );
      })}
      <path d="M264 113 H 288" fill="none" stroke="hsl(var(--border-strong))" strokeWidth={1.6} />
      <path d="m283 108 5 5 -5 5" fill="none" stroke="hsl(var(--border-strong))" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="300" cy="113" r="22" fill="none" stroke="hsl(var(--border))" strokeWidth={5} />
      <path d="M300 91 a22 22 0 0 1 15.4 37.7" fill="none" stroke="hsl(var(--accent))" strokeWidth={5} strokeLinecap="round" />
      <circle cx="300" cy="113" r="6" fill="hsl(var(--accent))" />
      {[40, 96, 152, 208].map((y) => (
        <g key={y}>
          <rect x="40" y={y + 60} width="130" height="5" rx="2.5" fill="hsl(var(--muted-foreground) / 0.28)" />
        </g>
      ))}
    </svg>
  );
}

/** Milestones along a project rail with a moving playhead. */
export function TimelineVisual() {
  const marks = [50, 118, 172, 230, 296];
  return (
    <svg viewBox="0 0 344 200" className="w-full" role="img" aria-label="Milestones along a project timeline">
      <defs>
        <Grad id="cl-time" />
      </defs>
      <path d="M36 118 H312" fill="none" stroke="url(#cl-time)" strokeWidth={1.6} />
      <path d="M36 118 H188" fill="none" stroke="hsl(var(--accent))" strokeWidth={1.8} />
      {marks.map((x, index) => (
        <g key={x}>
          <path
            d={`M${x} 108 l10 10 l-10 10 l-10 -10 Z`}
            fill={index < 3 ? "hsl(var(--accent) / 0.18)" : "hsl(var(--card))"}
            stroke={index < 3 ? "hsl(var(--accent) / 0.6)" : "hsl(var(--border-strong))"}
            strokeWidth={1.3}
          />
          {index < 3 && <path d={`M${x - 3} 118 l2.2 2.2 l4.4 -4.6`} fill="none" stroke="hsl(var(--accent))" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />}
          <rect
            x={x - 26}
            y={index % 2 ? 150 : 74}
            width="52"
            height="18"
            rx="9"
            fill="hsl(var(--card))"
            stroke="hsl(var(--border))"
          />
          <rect x={x - 16} y={index % 2 ? 157 : 81} width="32" height="4" rx="2" fill="hsl(var(--muted-foreground) / 0.35)" />
        </g>
      ))}
      <line x1="188" y1="86" x2="188" y2="152" stroke="hsl(var(--lavender) / 0.6)" strokeWidth={1.4} strokeDasharray="3 5" />
      <circle cx="188" cy="118" r="5" fill="hsl(var(--lavender))" />
    </svg>
  );
}

/** A team arranged around a shared effort, roles as quiet markers. */
export function CollabMapVisual() {
  const ring = [
    { x: 84, y: 72 },
    { x: 236, y: 72 },
    { x: 160, y: 46 },
    { x: 74, y: 158 },
    { x: 246, y: 158 },
  ];
  return (
    <svg viewBox="0 0 320 210" className="w-full" role="img" aria-label="A project team mapped around shared work">
      <defs>
        <Grad id="cl-collab" />
      </defs>
      {ring.map((n, index) => (
        <path
          key={`${n.x}-${n.y}`}
          d={`M160 108 L ${n.x} ${n.y}`}
          fill="none"
          stroke="url(#cl-collab)"
          strokeWidth={1.2}
          strokeDasharray={index % 2 ? "3 6" : undefined}
          className={index % 2 ? "animate-dash-flow" : undefined}
        />
      ))}
      {ring.map((n) => (
        <g key={`node-${n.x}-${n.y}`}>
          <circle cx={n.x} cy={n.y} r={19} fill="hsl(var(--card))" stroke="hsl(var(--border-strong))" />
          <circle cx={n.x} cy={n.y - 5} r={4.4} fill="hsl(var(--lavender) / 0.85)" />
          <path d={`M${n.x - 8} ${n.y + 9} a8 8 0 0 1 16 0`} fill="none" stroke="hsl(var(--muted-foreground) / 0.5)" strokeWidth={1.4} strokeLinecap="round" />
        </g>
      ))}
      <circle cx="160" cy="108" r="26" fill="hsl(var(--accent) / 0.08)" stroke="hsl(var(--accent) / 0.45)" />
      <circle cx="160" cy="108" r="6" fill="hsl(var(--accent))" />
      <circle cx="160" cy="108" r="38" fill="none" stroke="hsl(var(--accent) / 0.35)" strokeWidth={1.2} strokeDasharray="2 11" strokeLinecap="round" className="animate-spin-slow" style={{ transformOrigin: "160px 108px" }} />
    </svg>
  );
}
