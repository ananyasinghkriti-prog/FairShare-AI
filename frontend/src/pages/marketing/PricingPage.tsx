import { Link } from "react-router-dom";
import { PageShell, PageHero, Container, SectionHeading, Reveal, CtaBand } from "@/components/marketing/page";
import { ArrowTrail, IconFrame, Sparkle } from "@/components/marketing/decor";
import { Accordion } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { Check, Minus, ShieldCheck, Sparkle as SparkleIcon, Users } from "@/components/icons";

/**
 * Pricing.
 *
 * Tiers describe the capabilities that exist in the product today. No currency
 * amounts, discount percentages or usage statistics are shown, because none of
 * those are confirmed. Paid tiers are described by their access state.
 */

type Tier = {
  name: string;
  descriptor: string;
  summary: string;
  highlight: boolean;
  features: string[];
  cta: { label: string; to: string };
};

const tiers: Tier[] = [
  {
    name: "Free",
    descriptor: "Free",
    summary: "For individual students and small project teams.",
    highlight: false,
    features: [
      "Projects, members and invitations",
      "Task board with full history",
      "Milestones and documents",
      "Evidence collection and verification",
      "Contribution scoring with configurable weights",
      "Project activity timeline",
      "PDF report export",
    ],
    cta: { label: "Get started", to: "/signup" },
  },
  {
    name: "Pro",
    descriptor: "Pilot access",
    summary: "For advanced analytics and AI-assisted reports.",
    highlight: true,
    features: [
      "Everything in Free",
      "GitHub repository integration",
      "AI contribution analysis",
      "Team analytics across projects",
      "Automated report generation",
      "Weight tuning with explanations",
    ],
    cta: { label: "Request pilot access", to: "/contact" },
  },
  {
    name: "Institution",
    descriptor: "Contact us",
    summary: "For colleges, faculty and multiple project teams.",
    highlight: false,
    features: [
      "Everything in Pro",
      "Faculty supervision and reviews",
      "Multiple project teams and classes",
      "Institution-wide administration",
      "Audit log of workspace actions",
      "Named onboarding support",
    ],
    cta: { label: "Talk to us", to: "/contact" },
  },
];

const comparison: { capability: string; free: boolean; pro: boolean; institution: boolean }[] = [
  { capability: "Projects, tasks and evidence", free: true, pro: true, institution: true },
  { capability: "Contribution scoring and weights", free: true, pro: true, institution: true },
  { capability: "PDF report export", free: true, pro: true, institution: true },
  { capability: "GitHub repository integration", free: false, pro: true, institution: true },
  { capability: "AI contribution analysis", free: false, pro: true, institution: true },
  { capability: "Team analytics", free: false, pro: true, institution: true },
  { capability: "Faculty supervision and reviews", free: false, pro: false, institution: true },
  { capability: "Institution-wide administration", free: false, pro: false, institution: true },
];

const notes = [
  {
    icon: ShieldCheck,
    title: "Scores are not grades",
    text: "Contribution indicators are evidence-weighted and always show their method. Faculty decide what the record means.",
  },
  {
    icon: Users,
    title: "Built for the whole team",
    text: "Students keep their own record, team leads manage the project, and faculty review the work without changing it.",
  },
  {
    icon: SparkleIcon,
    title: "No fabricated numbers",
    text: "Where a plan depends on availability, we say so plainly rather than quoting a price we cannot stand behind.",
  },
];

const faqs = [
  {
    question: "What counts as evidence?",
    answer:
      "Commits, pull requests, issues, task completions, documents and milestone activity are collected as evidence, each linked back to the record it came from.",
  },
  {
    question: "How are contribution indicators calculated?",
    answer:
      "Indicators weigh quality over volume across code, tasks, documentation, collaboration and responsibilities. Every weight is configurable and each indicator shows how it was produced.",
  },
  {
    question: "What happens when evidence is missing?",
    answer:
      "Missing evidence is labelled as missing, never as failure. It is treated as a gap to be filled before review rather than a silent penalty.",
  },
  {
    question: "Do students need a GitHub account?",
    answer:
      "GitHub repository integration is part of the Pro plan. Projects can still track tasks, documents and milestones without it, and the record stays complete either way.",
  },
  {
    question: "Can faculty change a student's record?",
    answer:
      "No. Faculty review the work and can add their own annotations, but the underlying project record remains the student team's.",
  },
  {
    question: "Are contribution scores grades?",
    answer:
      "No. They are evidence-weighted indicators, not grades. ChainedLens explains each one so faculty can decide what the record means for their course.",
  },
];

function Cell({ value }: { value: boolean }) {
  return value ? (
    <Check className="mx-auto h-4 w-4 text-accent" />
  ) : (
    <Minus className="mx-auto h-4 w-4 text-muted-foreground/50" />
  );
}

export function PricingPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow={
          <>
            <Sparkle className="h-3.5 w-3.5" />
            Pricing
          </>
        }
        title={
          <>
            Plans that scale with the <span className="text-accent">coursework</span>.
          </>
        }
        description="Start free with everything a student team needs. Move to advanced analytics and institutional oversight when your department is ready."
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
                Talk to us
              </Button>
            </Link>
          </>
        }
      />

      <section className="border-b border-border">
        <Container className="py-20">
          <div className="grid items-start gap-6 lg:grid-cols-3">
            {tiers.map((tier, index) => (
              <Reveal key={tier.name} delay={index * 70}>
                <div
                  className={
                    tier.highlight
                      ? "relative flex h-full flex-col rounded-3xl border border-accent/40 bg-card p-8"
                      : "relative flex h-full flex-col rounded-3xl border border-border bg-card/50 p-8"
                  }
                >
                  {tier.highlight && (
                    <span className="absolute -top-3 left-8 rounded-md border border-accent/40 bg-accent/10 px-3 py-1 text-[11px] font-medium text-accent">
                      Most popular
                    </span>
                  )}
                  <h2 className="font-display text-lg font-semibold">{tier.name}</h2>
                  <p className="mt-4 font-display text-3xl font-semibold tracking-tight">{tier.descriptor}</p>
                  <p className="mt-2 text-sm text-muted-foreground">{tier.summary}</p>

                  <ul className="mt-7 space-y-3 text-sm">
                    {tier.features.map((feature) => (
                      <li key={feature} className="flex gap-3">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                        <span className="text-muted-foreground">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-auto pt-8">
                    <Link to={tier.cta.to} className="block">
                      <Button size="lg" variant={tier.highlight ? "default" : "outline"} className="w-full">
                        {tier.cta.label}
                      </Button>
                    </Link>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section className="border-b border-border bg-muted/20">
        <Container className="py-20">
          <Reveal>
            <SectionHeading
              align="center"
              eyebrow={
                <>
                  <ShieldCheck className="h-3.5 w-3.5 text-accent" />
                  Compare
                </>
              }
              title="What each plan includes."
              description="Every plan shares the same evidence-first foundation. Higher tiers add integration, intelligence and oversight."
            />
          </Reveal>

          <Reveal className="mt-12 overflow-hidden rounded-3xl border border-border bg-card/50">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="px-6 py-4 font-medium text-muted-foreground">Capability</th>
                    <th className="px-6 py-4 text-center font-medium">Free</th>
                    <th className="px-6 py-4 text-center font-medium">Pro</th>
                    <th className="px-6 py-4 text-center font-medium">Institution</th>
                  </tr>
                </thead>
                <tbody>
                  {comparison.map((row) => (
                    <tr key={row.capability} className="border-b border-border/60 last:border-0">
                      <td className="px-6 py-4">{row.capability}</td>
                      <td className="px-6 py-4">
                        <Cell value={row.free} />
                      </td>
                      <td className="px-6 py-4">
                        <Cell value={row.pro} />
                      </td>
                      <td className="px-6 py-4">
                        <Cell value={row.institution} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Reveal>
        </Container>
      </section>

      <section className="border-b border-border">
        <Container className="py-20">
          <div className="grid gap-x-10 gap-y-2 sm:grid-cols-2">
            {notes.map((note, index) => (
              <Reveal key={note.title} delay={index * 60}>
                <article className="rounded-2xl border border-transparent p-4 transition-colors duration-200 hover:border-border hover:bg-card/60">
                  <IconFrame>
                    <note.icon className="h-5 w-5" />
                  </IconFrame>
                  <h3 className="mt-4 font-display text-base font-semibold">{note.title}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{note.text}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section className="border-b border-border bg-muted/20">
        <Container className="py-20">
          <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[0.8fr_1.2fr]">
            <Reveal>
              <SectionHeading
                eyebrow="Questions"
                title="What teams ask before they start."
                description="The details that decide how the record is read. Everything else is answered in the product itself."
              />
            </Reveal>
            <Reveal delay={80}>
              <Accordion items={faqs} />
            </Reveal>
          </div>
        </Container>
      </section>

      <CtaBand
        title="Start free, upgrade when it matters."
        description="Create a project today. Institutional features are waiting when your department adopts the platform."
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
              Contact us
            </Button>
          </Link>
        }
      />
    </PageShell>
  );
}
