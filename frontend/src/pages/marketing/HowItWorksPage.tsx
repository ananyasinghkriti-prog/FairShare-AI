import { Link } from "react-router-dom";
import { PageShell, PageHero, Container, Reveal, CtaBand } from "@/components/marketing/page";
import { TimelineVisual, VisualFrame } from "@/components/marketing/visuals";
import { ArrowTrail, Sparkle } from "@/components/marketing/decor";
import { Button } from "@/components/ui/button";
import { Check } from "@/components/icons";

const steps = [
  {
    title: "Create a project",
    text: "Set the scope, the subject, the deadline and the visibility. The project becomes the container for every later record.",
    points: ["Name, subject and description", "Deadline and milestones", "Private, university or public"],
  },
  {
    title: "Invite teammates",
    text: "Roles are assigned per project, so the same student can lead one team and simply contribute to another.",
    points: ["Per-project roles", "Email invitations with expiry", "Owner, team lead and specialist roles"],
  },
  {
    title: "Connect GitHub",
    text: "Link the repository the team already uses. Activity is pulled in, and any identity mismatch is resolved by hand rather than guessed.",
    points: ["Repository linking", "Commit and pull request history", "Manual mapping when identities differ"],
  },
  {
    title: "Track activities",
    text: "Tasks, documents and milestones build the record as the semester runs, not in a rush at the end.",
    points: ["Task board with history", "Document and evidence library", "Milestone tracking"],
  },
  {
    title: "Analyse contributions",
    text: "Quality-weighted indicators are computed from the evidence on record, and each one explains how it was produced.",
    points: ["Configurable weights", "Per-contributor indicators", "Missing evidence labelled separately"],
  },
  {
    title: "Generate reports",
    text: "Produce individual, team or project reports, review them, and export a PDF that states its own method and limitations.",
    points: ["Individual and team reports", "Faculty review and feedback", "Authenticated PDF export"],
  },
];

const afterwards = [
  { title: "Students", text: "See their own record and the evidence behind it." },
  { title: "Team leads", text: "Spot responsibilities that were taken on but never finished." },
  { title: "Faculty", text: "Inspect the evidence before evaluating, and leave feedback on the record." },
];

export function HowItWorksPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow={
          <>
            <Sparkle className="h-3.5 w-3.5" />
            How it works
          </>
        }
        title={
          <>
            From the first commit to a <span className="text-accent">reviewable report</span>.
          </>
        }
        description="Six connected steps, in the order a semester actually happens. Each one adds evidence to the same record."
        actions={
          <>
            <Link to="/signup">
              <Button size="lg">
                Start a project
                <ArrowTrail />
              </Button>
            </Link>
            <Link to="/features">
              <Button size="lg" variant="outline">
                Browse features
              </Button>
            </Link>
          </>
        }
        visual={
          <VisualFrame label="Project timeline">
            <TimelineVisual />
          </VisualFrame>
        }
      />

      <Container className="py-20">
        <ol className="relative mx-auto max-w-3xl">
          <div
            aria-hidden
            className="absolute left-[27px] top-2 bottom-2 w-px bg-gradient-to-b from-accent/50 via-border-strong to-transparent"
          />
          {steps.map((step, index) => (
            <li key={step.title} className="relative pb-12 pl-20 last:pb-0">
              <span className="absolute left-0 top-0 flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-card font-display text-sm font-semibold text-accent">
                {String(index + 1).padStart(2, "0")}
              </span>
              <Reveal>
                <h2 className="font-display text-xl font-semibold tracking-tight">{step.title}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{step.text}</p>
                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                  {step.points.map((point) => (
                    <li key={point} className="flex gap-2.5 text-sm text-muted-foreground">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                      {point}
                    </li>
                  ))}
                </ul>
              </Reveal>
            </li>
          ))}
        </ol>
      </Container>

      <section className="border-y border-border bg-muted/20">
        <Container className="py-20">
          <Reveal>
            <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
              What each role sees afterwards.
            </h2>
          </Reveal>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {afterwards.map((item, index) => (
              <Reveal key={item.title} delay={index * 70}>
                <div className="h-full rounded-2xl border border-border bg-card/50 p-6">
                  <p className="font-display text-base font-semibold">{item.title}</p>
                  <p className="mt-2 text-sm text-muted-foreground">{item.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <CtaBand
        title="Ready to start the first project?"
        description="Invite a team, connect a repository and let the record build itself from the work you already do."
        primary={
          <Link to="/signup">
            <Button size="lg">
              Get started
              <ArrowTrail />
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
