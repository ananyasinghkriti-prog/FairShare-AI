import { Link } from "react-router-dom";
import { PageShell, PageHero, Container, SectionHeading, Reveal, CtaBand } from "@/components/marketing/page";
import { EvidenceVisual, FlowVisual, VisualFrame } from "@/components/marketing/visuals";
import { ArrowTrail, IconFrame, Sparkle } from "@/components/marketing/decor";
import { Button } from "@/components/ui/button";
import { ChartBar, Check, FileText, GanttChart, GraduationCap, ShieldCheck, Target, Users } from "@/components/icons";

const capabilities = [
  {
    icon: Users,
    title: "Class management",
    text: "Keep every student and every project team in one place, grouped the way you teach them.",
  },
  {
    icon: GanttChart,
    title: "Project monitoring",
    text: "Follow progress across all supervised projects without chasing updates.",
  },
  {
    icon: ChartBar,
    title: "Contribution distribution",
    text: "See how work is spread across a team before you sit down to evaluate it.",
  },
  {
    icon: Target,
    title: "Individual student analysis",
    text: "Open a single student's record and read the evidence attached to their contribution.",
  },
  {
    icon: ShieldCheck,
    title: "Evidence inspection",
    text: "Inspect the artefacts, verification state and gaps behind any indicator.",
  },
  {
    icon: FileText,
    title: "Report generation",
    text: "Generate individual and team reports, then export them for records or moderation.",
  },
];

const evaluation = [
  "Indicators explain their own method",
  "Missing evidence appears as a gap, not a penalty",
  "Feedback can be attached directly to a record",
  "Reports remain available for later review",
];

export function FacultyMarketingPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow={
          <>
            <Sparkle className="h-3.5 w-3.5" />
            For faculty
          </>
        }
        title={
          <>
            Evaluate with the <span className="text-accent">evidence in front of you</span>.
          </>
        }
        description="ChainedLens gives supervisors a denser, more analytical view than the student experience, built so a decision can be checked rather than trusted."
        actions={
          <>
            <Link to="/signup">
              <Button size="lg">
                Get started
                <ArrowTrail />
              </Button>
            </Link>
            <Link to="/contact">
              <Button size="lg" variant="outline">
                Discuss deployment
              </Button>
            </Link>
          </>
        }
        visual={
          <VisualFrame label="How an indicator is built">
            <FlowVisual />
          </VisualFrame>
        }
      />

      <section className="relative isolate overflow-hidden border-b border-border">
        <Container className="py-20">
          <Reveal>
            <SectionHeading
              eyebrow={
                <>
                  <GraduationCap className="h-3.5 w-3.5 text-accent" />
                  Oversight
                </>
              }
              title="Built for evaluation."
              description="The faculty view trades marketing simplicity for information density, because evaluation needs detail."
            />
          </Reveal>

          <div className="mt-12 grid gap-x-10 gap-y-2 lg:grid-cols-2">
            {capabilities.map((capability, index) => (
              <Reveal key={capability.title} delay={index * 50}>
                <article className="group flex gap-4 rounded-2xl border border-transparent p-4 transition-colors duration-200 hover:border-border hover:bg-card/60">
                  <IconFrame className="transition-colors duration-200 group-hover:border-accent/50 group-hover:text-accent">
                    <capability.icon className="h-5 w-5" />
                  </IconFrame>
                  <div>
                    <h3 className="font-display text-base font-semibold">{capability.title}</h3>
                    <p className="mt-1.5 text-sm text-muted-foreground">{capability.text}</p>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section className="border-b border-border bg-muted/20">
        <Container className="grid gap-12 py-20 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16">
          <Reveal>
            <SectionHeading
              eyebrow={
                <>
                  <ShieldCheck className="h-3.5 w-3.5 text-accent" />
                  Before you decide
                </>
              }
              title="Inspect the evidence, then make the call."
              description="Each record opens up to the artefacts behind it. The goal is a defensible decision, not a score that replaces your judgement."
            />
            <ul className="mt-8 space-y-3 text-sm">
              {evaluation.map((item) => (
                <li key={item} className="flex gap-3">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-6 rounded-2xl border border-border bg-card/50 p-4 text-sm text-muted-foreground">
              ChainedLens supports evaluation. It does not assign grades, and it does not claim that activity equals
              learning.
            </p>
          </Reveal>
          <Reveal delay={120}>
            <VisualFrame label="Evidence to report">
              <EvidenceVisual />
            </VisualFrame>
          </Reveal>
        </Container>
      </section>

      <CtaBand
        title="Bring ChainedLens to your department."
        description="Set up supervised projects, invite students and inspect the evidence for yourself."
        primary={
          <Link to="/contact">
            <Button size="lg">
              Talk to us
              <ArrowTrail />
            </Button>
          </Link>
        }
        secondary={
          <Link to="/pricing">
            <Button size="lg" variant="outline">
              View institutional plan
            </Button>
          </Link>
        }
      />
    </PageShell>
  );
}
