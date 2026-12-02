import type { ReactNode } from "react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { DotGrid, Orbs } from "@/components/marketing/decor";
import { FloatingContact, Parallax, Reveal, TextReveal } from "@/components/motion";
import { cn } from "@/lib/utils";

export { Reveal };

/** Standard chrome for a public marketing page. */
export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />
      <FloatingContact />
    </div>
  );
}

/** Centered, consistently padded content column. */
export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto max-w-6xl px-4 sm:px-6", className)}>{children}</div>;
}

/** Small label pill used above headings. */
export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-md border border-border bg-card/60 px-3 py-1 text-xs text-muted-foreground",
        className,
      )}
    >
      {children}
    </span>
  );
}

/**
 * Asymmetric page hero. When a visual is supplied the layout splits into two
 * unequal columns rather than a generic centered block.
 */
export function PageHero({
  eyebrow,
  title,
  description,
  actions,
  meta,
  visual,
}: {
  eyebrow: ReactNode;
  title: ReactNode;
  description: ReactNode;
  actions?: ReactNode;
  meta?: ReactNode;
  visual?: ReactNode;
}) {
  return (
    <section className="relative isolate overflow-hidden border-b border-border">
      <Orbs />
      <DotGrid />
      <div aria-hidden className="grain pointer-events-none absolute inset-0 -z-10 opacity-[0.03]" />
      <div
        className={cn(
          "mx-auto grid items-center gap-12 px-4 py-20 sm:px-6 lg:py-28",
          visual ? "max-w-6xl lg:grid-cols-[1.05fr_0.95fr] lg:gap-16" : "max-w-3xl",
        )}
      >
        <div className="animate-fade-up">
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 className="mt-6 text-balance font-display text-4xl font-medium leading-[1.05] tracking-tight sm:text-5xl lg:text-[3.25rem]">
            {title}
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">{description}</p>
          {actions && <div className="mt-8 flex flex-wrap items-center gap-3">{actions}</div>}
          {meta && <div className="mt-9">{meta}</div>}
        </div>
        {visual && (
          <div className="animate-fade-up" style={{ animationDelay: "120ms" }}>
            <Parallax speed={0.05}>{visual}</Parallax>
          </div>
        )}
      </div>
    </section>
  );
}

/** Heading block for a content section. */
export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <div className={cn(align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl", className)}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 className="mt-5 text-balance font-display text-3xl font-medium tracking-tight sm:text-4xl">{title}</h2>
      {description && <p className="mt-4 text-muted-foreground">{description}</p>}
    </div>
  );
}

/** Closing call to action shared by marketing pages. */
export function CtaBand({
  title,
  description,
  primary,
  secondary,
}: {
  title: ReactNode;
  description: ReactNode;
  primary: ReactNode;
  secondary?: ReactNode;
}) {
  return (
    <section className="relative isolate overflow-hidden border-t border-border">
      <DotGrid />
      <div className="mx-auto flex max-w-3xl flex-col items-center px-4 py-24 text-center sm:px-6">
        <h2 className="text-balance font-display text-3xl font-medium tracking-tight sm:text-4xl">
          {typeof title === "string" ? <TextReveal text={title} /> : title}
        </h2>
        <p className="mt-4 max-w-xl text-muted-foreground">{description}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {primary}
          {secondary}
        </div>
      </div>
    </section>
  );
}
