import { Link } from "react-router-dom";
import { PageShell, PageHero, Container, SectionHeading, Reveal, CtaBand } from "@/components/marketing/page";
import { ContributionGraphVisual, EvidenceVisual, VisualFrame } from "@/components/marketing/visuals";
import { ArrowTrail, IconFrame, Sparkle } from "@/components/marketing/decor";
import { Button } from "@/components/ui/button";
import { Check, Clock, FileText, GitBranch, ListChecks, ShieldCheck, Target } from "@/components/icons";

const benefits = [
  {
    icon: Target,
    title: "Personal contribution tracking",
    text: "Your own record, separate from the team total, built from the work you actually did.",
  },
  {
    icon: GitBranch,
    title: "GitHub history in context",
    text: "Commits and pull requests shown inside the project story rather than as a bare count.",
  },
  {
    icon: ListChecks,
    title: "Task completion you can point to",
    text: "Every task keeps its history, its evidence and its verification.",
  },
  {
    icon: ShieldCheck,
    title: "Responsibility tracking",
    text: "See what you took on and what is still open, before the deadline arrives.",
  },
  {
    icon: FileText,
    title: "Evidence-backed reports",
    text: "Export a report that shows its method and its gaps, rather than a single unexplained number.",
  },
  {
    icon: Clock,
    title: "Personal progress over time",
    text: "Watch your own record build through the term, week by week.",
  },
];

const term = [
  { title: "Join", text: "Create a project or accept an invitation." },
  { title: "Work", text: "Track tasks and keep evidence attached." },
  { title: "Connect", text: "Let repository activity flow into the record." },
  { title: "Review", text: "Open your record and export a report." },
];

export function StudentsPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow={
          <>
            <Sparkle className="h-3.5 w-3.5" />
            For students
          </>
        }
        title={
          <>
            Show the work behind the <span className="text-accent">deadline</span>.
          </>
        }
        description="Group projects are remembered by the last demo and the loudest voice. ChainedLens keeps a record of what you actually built, so the effort is visible when it counts."
        actions={
          <>
            <Link to="/signup">
              <Button size="lg">
                Get started
                <ArrowTrail />
              </Button>
            </Link>
            <Link to="/how-it-works">
              <Button size="lg" variant="outline">
                How it works
              </Button>
            </Link>
          </>
        }
        visual={
          <VisualFrame label="Your contribution map">
            <ContributionGraphVisual />
          </VisualFrame>
        }
      />

      <section className="relative isolate overflow-hidden border-b border-border">
        <Container className="py-20">
          <Reveal>
            <SectionHeading
              eyebrow={
                <>
                  <Target className="h-3.5 w-3.5 text-accent" />
                  What you get
                </>
              }
              title="A record that belongs to you."
              description="Everything is attached to your account and your project, so the record follows the work rather than the group average."
            />
          </Reveal>

          <div className="mt-12 grid gap-x-10 gap-y-2 lg:grid-cols-2">
            {benefits.map((benefit, index) => (
              <Reveal key={benefit.title} delay={index * 50}>
                <article className="group flex gap-4 rounded-2xl border border-transparent p-4 transition-colors duration-200 hover:border-border hover:bg-card/60">
                  <IconFrame className="transition-colors duration-200 group-hover:border-accent/50 group-hover:text-accent">
                    <benefit.icon className="h-5 w-5" />
                  </IconFrame>
                  <div>
                    <h3 className="font-display text-base font-semibold">{benefit.title}</h3>
                    <p className="mt-1.5 text-sm text-muted-foreground">{benefit.text}</p>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section className="border-b border-border bg-muted/20">
        <Container className="py-20">
          <Reveal>
            <SectionHeading
              eyebrow={
                <>
                  <Clock className="h-3.5 w-3.5 text-accent" />
                  Across a term
                </>
              }
              title="Four habits, one record."
              description="Nothing extra to learn. The record is built from the work the team is already doing."
            />
          </Reveal>

          <ol className="relative mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div
              aria-hidden
              className="absolute left-0 right-0 top-6 hidden h-px bg-gradient-to-r from-transparent via-border-strong to-transparent lg:block"
            />
            {term.map((item, index) => (
              <li key={item.title} className="relative">
                <Reveal delay={index * 60}>
                  <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-card font-display text-sm font-semibold text-accent">
                    {String(index + 1).padStart(2, "0")}
                  </div>
                  <h3 className="mt-5 font-display text-base font-semibold">{item.title}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{item.text}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section className="relative isolate overflow-hidden">
        <Container className="grid gap-12 py-20 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16">
          <Reveal>
            <SectionHeading
              eyebrow={
                <>
                  <ShieldCheck className="h-3.5 w-3.5 text-accent" />
                  Evidence, not assertion
                </>
              }
              title="Every claim has something behind it."
              description="Attach the artefact, note who verified it, and the record stays honest even when the project gets messy."
            />
            <ul className="mt-8 space-y-3 text-sm">
              {[
                "Evidence linked to a task or a person",
                "Verification with a named reviewer",
                "Missing evidence labelled, never penalised",
              ].map((item) => (
                <li key={item} className="flex gap-3">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  {item}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={120}>
            <VisualFrame label="Evidence to report">
              <EvidenceVisual />
            </VisualFrame>
          </Reveal>
        </Container>
      </section>

      <CtaBand
        title="Start your first record."
        description="Bring a project, invite a team and let the evidence collect as you work."
        primary={
          <Link to="/signup">
            <Button size="lg">
              Get started
              <ArrowTrail />
            </Button>
          </Link>
        }
        secondary={
          <Link to="/pricing">
            <Button size="lg" variant="outline">
              View pricing
            </Button>
          </Link>
        }
      />
    </PageShell>
  );
}
