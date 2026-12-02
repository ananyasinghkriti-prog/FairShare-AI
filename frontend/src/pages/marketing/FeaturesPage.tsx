import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { PageShell, PageHero, Container, Reveal, CtaBand } from "@/components/marketing/page";
import {
  ActivityTrailVisual,
  CollabMapVisual,
  ContributionGraphVisual,
  FlowVisual,
  TimelineVisual,
  VisualFrame,
} from "@/components/marketing/visuals";
import { ArrowTrail, IconFrame, Sparkle } from "@/components/marketing/decor";
import { Button } from "@/components/ui/button";
import { ChartBar, Check, FileText, GanttChart, GitBranch, Layers, ListChecks, ShieldCheck, Target } from "@/components/icons";
import { cn } from "@/lib/utils";

type Feature = {
  icon: typeof GitBranch;
  title: string;
  text: string;
  visual?: ReactNode;
  bullets?: string[];
};

const features: Feature[] = [
  {
    icon: GitBranch,
    title: "GitHub integration",
    text: "Link the repository a team already uses. Commits, pull requests, reviews and issues become part of the project record.",
    visual: (
      <VisualFrame label="Repository activity" caption="Branches, commits and merged pull requests seen as one trail.">
        <ActivityTrailVisual />
      </VisualFrame>
    ),
  },
  {
    icon: Target,
    title: "Contribution tracking",
    text: "Each contributor is connected to the work they touched, so a record exists for every member rather than for the team as a whole.",
    visual: (
      <VisualFrame label="Contribution map" caption="Contributors linked to the shared project record.">
        <ContributionGraphVisual />
      </VisualFrame>
    ),
  },
  {
    icon: Layers,
    title: "AI contribution analysis",
    text: "Signals are combined through configurable weights into indicators that arrive with an explanation and the evidence behind them.",
    visual: (
      <VisualFrame label="How an indicator is built" caption="Weights stay configurable, so a department can decide what matters.">
        <FlowVisual />
      </VisualFrame>
    ),
  },
  {
    icon: ListChecks,
    title: "Task management",
    text: "Plan work, assign it, and keep the history of every change.",
    bullets: [
      "Board and list views",
      "Priority, complexity and deadlines",
      "Verified completion rather than a checkbox",
      "Full status history per task",
      "Task comments and discussion",
    ],
  },
  {
    icon: GanttChart,
    title: "Activity timeline",
    text: "A single chronological narrative of the project, from the first invitation to the latest review.",
    visual: (
      <VisualFrame label="Project timeline" caption="Milestones, decisions and reviews read in sequence.">
        <TimelineVisual />
      </VisualFrame>
    ),
  },
  {
    icon: ShieldCheck,
    title: "Evidence collection",
    text: "Attach the artefact behind the work, and let it be verified.",
    bullets: [
      "Evidence linked to a task or a person",
      "Documents, links and notes",
      "Verification with a named reviewer",
      "Missing evidence surfaced, not hidden",
      "Everything inspectable by faculty",
    ],
  },
  {
    icon: FileText,
    title: "Automated reports",
    text: "Generate team and individual reports, then export them.",
    bullets: [
      "Individual, team and project reports",
      "Methodology stated in the document",
      "Limitations and gaps listed openly",
      "Historical reports kept together",
      "Authenticated PDF export",
    ],
  },
  {
    icon: ChartBar,
    title: "Team analytics",
    text: "See how work is distributed across a team, and where a responsibility was taken on but never evidenced.",
    visual: (
      <VisualFrame label="Team map" caption="A team arranged around shared work, roles and responsibilities.">
        <CollabMapVisual />
      </VisualFrame>
    ),
  },
];

export function FeaturesPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow={
          <>
            <Sparkle className="h-3.5 w-3.5" />
            Features
          </>
        }
        title={
          <>
            Everything the record needs to be <span className="text-accent">trustworthy</span>.
          </>
        }
        description="Eight capabilities, each feeding one evidence-backed record. Open any indicator and you can see exactly what produced it."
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
                See how it works
              </Button>
            </Link>
          </>
        }
        visual={
          <VisualFrame label="Contribution map">
            <ContributionGraphVisual />
          </VisualFrame>
        }
      />

      <Container className="py-20">
        <div className="space-y-16 lg:space-y-24">
          {features.map((feature, index) => (
            <FeatureRow key={feature.title} feature={feature} index={index} />
          ))}
        </div>
      </Container>

      <CtaBand
        title="See the record take shape."
        description="Create a project, connect the repository and watch the evidence build up in the order the work happens."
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

function FeatureRow({ feature, index }: { feature: Feature; index: number }) {
  const { visual, bullets } = feature;

  if (!visual && bullets) {
    return (
      <Reveal>
        <div className="grid gap-8 rounded-3xl border border-border bg-card/40 p-8 lg:grid-cols-[1fr_1fr] lg:items-center">
          <div>
            <IconFrame>
              <feature.icon className="h-5 w-5" />
            </IconFrame>
            <h2 className="mt-5 font-display text-2xl font-semibold tracking-tight">{feature.title}</h2>
            <p className="mt-3 text-muted-foreground">{feature.text}</p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            {bullets.map((item) => (
              <li key={item} className="flex gap-3 text-sm">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </Reveal>
    );
  }

  const visualFirst = index % 2 === 1;

  return (
    <Reveal>
      <div className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-16">
        <div className={cn(visualFirst && "lg:order-2")}>
          <IconFrame>
            <feature.icon className="h-5 w-5" />
          </IconFrame>
          <h2 className="mt-5 font-display text-2xl font-semibold tracking-tight">{feature.title}</h2>
          <p className="mt-3 text-muted-foreground">{feature.text}</p>
          {bullets && (
            <ul className="mt-6 space-y-2.5 text-sm text-muted-foreground">
              {bullets.map((item) => (
                <li key={item} className="flex gap-3">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  {item}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className={cn(visualFirst && "lg:order-1")}>{visual}</div>
      </div>
    </Reveal>
  );
}
