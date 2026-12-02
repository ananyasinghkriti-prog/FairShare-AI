import { Link } from "react-router-dom";
import { PageShell, Container, Eyebrow, SectionHeading, Reveal, CtaBand } from "@/components/marketing/page";
import { HeroVisual } from "@/components/marketing/HeroVisual";
import { InterfacePreview } from "@/components/marketing/InterfacePreview";
import { ArrowTrail, DotGrid, Sparkle } from "@/components/marketing/decor";
import { Magnetic, Parallax } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { Activity, ArrowRight, Check, Layers } from "@/components/icons";

const steps = [
  { title: "Create a project", text: "Set the scope, the subject and the team." },
  { title: "Invite teammates", text: "Roles are assigned per project, not globally." },
  { title: "Connect GitHub", text: "Link the repository the team already uses." },
  { title: "Track activities", text: "Tasks, documents and milestones build the record." },
  { title: "Analyse contributions", text: "Quality-weighted indicators with evidence attached." },
  { title: "Generate reports", text: "A report that states its method and its gaps." },
];

const promises = ["Quality over commit count", "Missing evidence labelled", "Built for faculty review"];

export function HomePage() {
  return (
    <PageShell>
      <Hero />
      <Workspace />
      <HowItWorks />
      <CtaBand
        title="Ready to make contributions reviewable?"
        description="Bring your team, connect your repository and let the record speak for the work."
        primary={
          <Link to="/signup">
            <Button size="lg">
              Get started
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Button>
          </Link>
        }
        secondary={
          <Link to="/contact">
            <Button size="lg" variant="outline">
              Talk to us
            </Button>
          </Link>
        }
      />
    </PageShell>
  );
}

function Hero() {
  return (
    <section className="relative isolate overflow-hidden">
      <DotGrid className="opacity-40" />
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 pb-24 pt-20 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:pt-28">
        <div className="animate-fade-up">
          <Eyebrow>
            <Sparkle className="h-3.5 w-3.5" />
            Evidence-based contribution tracking
          </Eyebrow>

          <h1 className="mt-6 text-balance font-display text-4xl font-medium leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
            Every contribution <span className="text-accent">deserves to be seen</span>.
          </h1>

          <p className="mt-6 max-w-xl text-lg text-muted-foreground">
            ChainedLens gathers commits, tasks, documents and responsibilities into one transparent record, then explains
            how each contribution indicator was produced.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Magnetic>
              <Link to="/signup">
                <Button size="lg">
                  Get started
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Button>
              </Link>
            </Magnetic>
            <Link to="/how-it-works">
              <Button size="lg" variant="outline">
                See how it works
                <ArrowTrail />
              </Button>
            </Link>
          </div>

          <ul className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted-foreground">
            {promises.map((item) => (
              <li key={item} className="inline-flex items-center gap-2">
                <Check className="h-4 w-4 text-accent" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="animate-fade-up" style={{ animationDelay: "120ms" }}>
          <HeroVisual />
        </div>
      </div>
    </section>
  );
}

function Workspace() {
  return (
    <section className="relative isolate overflow-hidden border-y border-border">
      <Container className="grid gap-12 py-24 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-16">
        <Reveal>
          <SectionHeading
            eyebrow={
              <>
                <Layers className="h-3.5 w-3.5 text-accent" />
                The workspace
              </>
            }
            title="A workspace shaped around evidence."
            description="The student and faculty views are built on the same record, so a conversation about contribution always starts from something concrete."
          />
          <ul className="mt-8 space-y-3 text-sm text-muted-foreground">
            {["Grouped navigation that follows the work", "Contribution and evidence side by side", "Reports that state their own method"].map(
              (item) => (
                <li key={item} className="flex gap-3">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  {item}
                </li>
              ),
            )}
          </ul>
        </Reveal>
        <Reveal delay={120}>
          <Parallax speed={0.05}>
            <InterfacePreview />
          </Parallax>
        </Reveal>
      </Container>
    </section>
  );
}

function HowItWorks() {
  return (
    <Container className="py-24">
      <Reveal>
        <SectionHeading
          eyebrow={
            <>
              <Activity className="h-3.5 w-3.5 text-accent" />
              How it works
            </>
          }
          title="From first commit to a clear report."
          description="Six steps, in the order a semester actually happens."
        />
      </Reveal>

      <ol className="relative mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step.title}>
            <Reveal delay={index * 60}>
              <div className="group flex gap-4">
                <div className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-border bg-card font-display text-sm font-semibold text-accent transition-colors group-hover:border-accent/50">
                  {String(index + 1).padStart(2, "0")}
                </div>
                <div>
                  <h3 className="font-display text-base font-semibold">{step.title}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{step.text}</p>
                </div>
              </div>
            </Reveal>
          </li>
        ))}
      </ol>

      <Reveal className="mt-10">
        <Link to="/how-it-works" className="group inline-flex items-center gap-1.5 text-sm font-medium text-accent">
          See the full workflow
          <ArrowTrail />
        </Link>
      </Reveal>
    </Container>
  );
}
