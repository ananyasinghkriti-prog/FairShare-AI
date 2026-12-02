import { Link } from "react-router-dom";
import { PageShell, PageHero, Container, SectionHeading, Reveal, CtaBand } from "@/components/marketing/page";
import { ArrowTrail, IconFrame, Sparkle } from "@/components/marketing/decor";
import { TimelineVisual, VisualFrame } from "@/components/marketing/visuals";
import { Button } from "@/components/ui/button";
import { Check, Compass, FileText, ShieldCheck, Target } from "@/components/icons";

const principles = [
  {
    icon: Target,
    title: "Evidence over assertion",
    text: "A contribution should be traceable to something real: a task, a commit, a document, a signature. If we cannot show where a number came from, we do not show the number.",
  },
  {
    icon: ShieldCheck,
    title: "Explanation over verdict",
    text: "The platform describes how a record was produced and what is missing. It does not decide who deserves credit. That judgement belongs to faculty.",
  },
  {
    icon: Compass,
    title: "Fairness over convenience",
    text: "Missing evidence is labelled, never silently treated as failure. Quiet, careful work deserves the same visibility as loud work.",
  },
];

const mission = [
  "Make individual contribution visible inside group projects.",
  "Keep the evidence attached to the work that produced it.",
  "Explain every indicator rather than presenting a bare score.",
  "Leave evaluation where it belongs, with faculty.",
];

const vision = [
  "A course where no student's effort disappears into an average.",
  "A review that opens with evidence, not with argument.",
  "A record that travels with the student, term after term.",
];

export function AboutPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow={
          <>
            <Sparkle className="h-3.5 w-3.5" />
            About ChainedLens
          </>
        }
        title={
          <>
            Built because identical marks hide <span className="text-accent">unequal work</span>.
          </>
        }
        description="Group projects are remembered by the final demo and the loudest voice. The hours spent, the bugs fixed, the documentation written quietly on a Sunday rarely survive into the grade."
        actions={
          <>
            <Link to="/how-it-works">
              <Button size="lg" variant="outline">
                How it works
                <ArrowTrail />
              </Button>
            </Link>
            <Link to="/contact">
              <Button size="lg" variant="ghost">
                Talk to us
              </Button>
            </Link>
          </>
        }
        visual={
          <VisualFrame label="The record, over a term" caption="Milestones accumulate into a history that can be reviewed.">
            <TimelineVisual />
          </VisualFrame>
        }
      />

      <section className="border-b border-border">
        <Container className="grid gap-12 py-20 lg:grid-cols-[1fr_0.9fr] lg:gap-16">
          <Reveal>
            <SectionHeading
              eyebrow={
                <>
                  <FileText className="h-3.5 w-3.5 text-accent" />
                  Our story
                </>
              }
              title="A record that keeps its receipts."
            />
            <div className="mt-6 space-y-4 text-muted-foreground">
              <p>
                ChainedLens began as a response to a familiar problem: a team of five submits one report, and the mark is
                shared. The student who built the backend, the one who wrote the documentation and the one who organised
                the timeline all receive the same grade, whether they contributed everything or nothing.
              </p>
              <p>
                We built a platform where the work leaves a trail as it happens. Tasks keep their history. Evidence stays
                attached to whoever produced it. Repository activity is placed in the context of a project rather than
                reduced to a commit count.
              </p>
              <p>
                The result is not a rank. It is a reviewable record that a supervisor, an examiner or a student can open
                and understand.
              </p>
            </div>
          </Reveal>

          <Reveal delay={120}>
            <div className="rounded-3xl border border-border bg-card/50 p-8">
              <h3 className="font-display text-base font-semibold">What we do not claim</h3>
              <ul className="mt-5 space-y-4 text-sm text-muted-foreground">
                <li className="flex gap-3">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  A dashboard cannot measure learning.
                </li>
                <li className="flex gap-3">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  More commits does not mean a better contributor.
                </li>
                <li className="flex gap-3">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  No score should be read as a grade.
                </li>
                <li className="flex gap-3">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  Evidence can show effort. It cannot decide merit.
                </li>
              </ul>
            </div>
          </Reveal>
        </Container>
      </section>

      <section className="border-b border-border bg-muted/20">
        <Container className="py-20">
          <Reveal>
            <SectionHeading
              eyebrow={
                <>
                  <Compass className="h-3.5 w-3.5 text-accent" />
                  How we think
                </>
              }
              title="Three principles behind the product."
            />
          </Reveal>

          <div className="mt-12 grid gap-x-10 gap-y-2 sm:grid-cols-2">
            {principles.map((principle, index) => (
              <Reveal key={principle.title} delay={index * 60}>
                <article className="h-full rounded-2xl border border-transparent p-4 transition-colors duration-200 hover:border-border hover:bg-card/60">
                  <IconFrame>
                    <principle.icon className="h-5 w-5" />
                  </IconFrame>
                  <h3 className="mt-4 font-display text-base font-semibold">{principle.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{principle.text}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section className="border-b border-border">
        <Container className="grid gap-10 py-20 lg:grid-cols-2 lg:gap-16">
          <Reveal>
            <div className="rounded-3xl border border-border bg-card/50 p-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">Mission</p>
              <ul className="mt-6 space-y-4">
                {mission.map((item) => (
                  <li key={item} className="flex gap-3 text-sm text-muted-foreground">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <div className="rounded-3xl border border-border bg-card/50 p-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">Vision</p>
              <ul className="mt-6 space-y-4">
                {vision.map((item) => (
                  <li key={item} className="flex gap-3 text-sm text-muted-foreground">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </Container>
      </section>

      <section className="border-b border-border bg-muted/20">
        <Container className="py-16">
          <Reveal>
            <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-border bg-card/50 p-8 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-display text-lg font-semibold">Built for university demonstration</h2>
                <p className="mt-2 max-w-xl text-sm text-muted-foreground">
                  ChainedLens is designed for faculty evaluation, student exhibitions and university demonstrations, where
                  a clear, reviewable contribution record is worth more than a single unexplained figure.
                </p>
              </div>
              <Link to="/features" className="group inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-accent">
                Explore features
                <ArrowTrail />
              </Link>
            </div>
          </Reveal>
        </Container>
      </section>

      <CtaBand
        title="Read the work, not the average."
        description="Create a project and let the evidence gather as your team builds."
        primary={
          <Link to="/signup">
            <Button size="lg">
              Get started
              <ArrowTrail />
            </Button>
          </Link>
        }
        secondary={
          <Link to="/how-it-works">
            <Button size="lg" variant="outline">
              See how it works
            </Button>
          </Link>
        }
      />
    </PageShell>
  );
}
