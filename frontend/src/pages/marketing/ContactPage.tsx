import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { PageShell, PageHero, Container, SectionHeading, Reveal } from "@/components/marketing/page";
import { IconFrame, Sparkle } from "@/components/marketing/decor";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, SubmitButton, Textarea } from "@/components/ui/primitives";
import { CheckCircle2, Clock, Compass, Mail, MessageSquare, ShieldCheck } from "@/components/icons";

/**
 * Contact.
 *
 * The form validates locally and reports its result honestly. This deployment
 * has no contact delivery endpoint configured, so the page never claims a
 * message was sent when it was not.
 */

const subjects = [
  { value: "", label: "Choose a subject" },
  { value: "general", label: "General enquiry" },
  { value: "pilot", label: "Request pilot access" },
  { value: "institution", label: "Institution and faculty adoption" },
  { value: "setup", label: "Setup and configuration help" },
  { value: "other", label: "Something else" },
];

const topics = [
  {
    icon: Compass,
    title: "Adopting ChainedLens",
    text: "Bring your department, a course or a single capstone team onto the platform.",
  },
  {
    icon: ShieldCheck,
    title: "Pilot access",
    text: "Ask about advanced analytics, GitHub integration and AI-assisted reports.",
  },
  {
    icon: Clock,
    title: "Setup help",
    text: "Questions about Supabase configuration, GitHub OAuth or running the stack locally.",
  },
];

type Errors = Partial<Record<"name" | "email" | "subject" | "message", string>>;

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: Errors = {};
    if (!name.trim()) next.name = "Please tell us your name.";
    if (!email.trim()) next.email = "Please add an email address.";
    else if (!emailPattern.test(email.trim())) next.email = "That email address does not look complete.";
    if (!subject) next.subject = "Please choose a subject.";
    if (message.trim().length < 12) next.message = "Please add a little more detail.";
    setErrors(next);
    setSubmitted(Object.keys(next).length === 0);
  }

  return (
    <PageShell>
      <PageHero
        eyebrow={
          <>
            <Sparkle className="h-3.5 w-3.5" />
            Contact
          </>
        }
        title={
          <>
            Let us talk about your <span className="text-accent">course</span>.
          </>
        }
        description="Questions about adopting ChainedLens, requesting pilot access, or running the stack yourself are all welcome. Send a note and we will point you in the right direction."
      />

      <section className="border-b border-border">
        <Container className="grid gap-12 py-20 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <Reveal>
            <SectionHeading
              eyebrow={
                <>
                  <Mail className="h-3.5 w-3.5 text-accent" />
                  How we can help
                </>
              }
              title="Start with the topic closest to you."
              description="Choose the subject that fits best; it helps your message reach the right person faster."
            />

            <div className="mt-10 space-y-3">
              {topics.map((topic) => (
                <article
                  key={topic.title}
                  className="flex gap-4 rounded-2xl border border-border bg-card/40 p-5 transition-colors duration-200 hover:border-border-strong"
                >
                  <IconFrame>
                    <topic.icon className="h-5 w-5" />
                  </IconFrame>
                  <div>
                    <h3 className="font-display text-sm font-semibold">{topic.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{topic.text}</p>
                  </div>
                </article>
              ))}
            </div>
          </Reveal>

          <Reveal delay={120}>
            <div className="rounded-3xl border border-border bg-card/50 p-6 sm:p-8">
              <h2 className="font-display text-lg font-semibold">Send a message</h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                All fields are required. You will see the result of your submission immediately.
              </p>

              <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Name">
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      autoComplete="name"
                      aria-invalid={Boolean(errors.name)}
                    />
                    {errors.name && <p className="text-xs text-danger">{errors.name}</p>}
                  </Field>

                  <Field label="Email">
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@university.edu"
                      autoComplete="email"
                      aria-invalid={Boolean(errors.email)}
                    />
                    {errors.email && <p className="text-xs text-danger">{errors.email}</p>}
                  </Field>
                </div>

                <Field label="Subject">
                  <Select value={subject} onChange={(e) => setSubject(e.target.value)} aria-invalid={Boolean(errors.subject)}>
                    {subjects.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                  {errors.subject && <p className="text-xs text-danger">{errors.subject}</p>}
                </Field>

                <Field label="Message">
                  <Textarea
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      setSubmitted(false);
                    }}
                    placeholder="Tell us about your course, your team or your question."
                    rows={6}
                    aria-invalid={Boolean(errors.message)}
                  />
                  {errors.message && <p className="text-xs text-danger">{errors.message}</p>}
                </Field>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <SubmitButton type="submit">
                    <MessageSquare className="h-4 w-4" />
                    Send message
                  </SubmitButton>
                  {submitted && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-success">
                      <CheckCircle2 className="h-4 w-4" />
                      Message validated
                    </span>
                  )}
                </div>
              </form>

              {submitted && (
                <div
                  className="mt-6 rounded-2xl border border-accent/35 bg-accent/10 p-5 text-sm"
                  role="status"
                  aria-live="polite"
                >
                  <p className="font-medium text-accent">Your message is ready.</p>
                  <p className="mt-2 text-muted-foreground">
                    Delivery is not yet connected in this deployment, so nothing has been sent. Your details stay in this
                    browser until a contact endpoint is configured.
                  </p>
                  <p className="mt-2 text-muted-foreground">
                    In the meantime, reach your faculty administrator or open an issue in your deployment repository.
                  </p>
                </div>
              )}
            </div>
          </Reveal>
        </Container>
      </section>

      <section className="bg-muted/20">
        <Container className="py-16">
          <Reveal>
            <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-border bg-card/50 p-8 sm:flex-row sm:items-center">
              <div className="flex gap-4">
                <IconFrame>
                  <MessageSquare className="h-5 w-5" />
                </IconFrame>
                <div>
                  <h2 className="font-display text-base font-semibold">Prefer to look around first</h2>
                  <p className="mt-1.5 max-w-xl text-sm text-muted-foreground">
                    See exactly how the record is built, from the first task to the exported report.
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 gap-3">
                <Link to="/how-it-works">
                  <Button variant="outline">How it works</Button>
                </Link>
                <Link to="/pricing">
                  <Button variant="ghost">Pricing</Button>
                </Link>
              </div>
            </div>
          </Reveal>
        </Container>
      </section>
    </PageShell>
  );
}
