import { Logo } from "@/components/Logo";
import { ContributionGraphVisual } from "@/components/marketing/visuals";
import { cn } from "@/lib/utils";

const rail = [
  { group: "Overview", items: ["Dashboard"], active: true },
  { group: "Workspace", items: ["My projects", "Tasks"] },
  { group: "Tracking", items: ["Contributions", "Activity", "Evidence"] },
  { group: "Intelligence", items: ["Analysis", "Analytics"] },
  { group: "Reporting", items: ["Reports"] },
];

/**
 * A structural preview of the ChainedLens workspace.
 *
 * It shows the real information architecture and the chained-evidence motif,
 * deliberately without any invented records, figures or charts, so nothing here
 * can be mistaken for live product data.
 */
export function InterfacePreview({ className }: { className?: string }) {
  return (
    <figure className={cn("relative isolate overflow-hidden rounded-3xl border border-border bg-card/50", className)}>
      <div className="dot-grid dot-grid-fade pointer-events-none absolute inset-0" />

      <div className="relative grid gap-0 sm:grid-cols-[190px_1fr]">
        <div className="hidden flex-col gap-5 border-r border-border p-5 sm:flex">
          <Logo />
          <nav className="space-y-5" aria-hidden>
            {rail.map((section) => (
              <div key={section.group}>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/70">
                  {section.group}
                </p>
                <ul className="mt-2 space-y-1">
                  {section.items.map((item) => (
                    <li
                      key={item}
                      className={cn(
                        "rounded-lg px-2.5 py-1.5 text-xs",
                        section.active ? "bg-accent/10 text-accent" : "text-muted-foreground",
                      )}
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-display text-sm font-semibold">Contribution evidence</p>
              <p className="text-xs text-muted-foreground">Every record traces back to real project activity</p>
            </div>
            <span className="hidden rounded-md border border-border bg-background/60 px-3 py-1 text-[11px] text-muted-foreground sm:inline">
              Workspace
            </span>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {["Code", "Tasks", "Documentation"].map((label) => (
              <div key={label} className="rounded-2xl border border-border bg-background/40 p-3">
                <p className="text-[11px] text-muted-foreground">{label}</p>
                <span className="mt-3 block h-1.5 w-full rounded-full bg-muted" />
              </div>
            ))}
          </div>

          <div className="mt-5 rounded-2xl border border-border bg-background/40 p-4">
            <ContributionGraphVisual />
          </div>
        </div>
      </div>

      <figcaption className="relative border-t border-border px-5 py-3 text-xs text-muted-foreground sm:px-6">
        Interface structure, ready for your team's real data.
      </figcaption>
    </figure>
  );
}
