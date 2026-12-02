import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/primitives";
import { IconFrame, Orbs, DotGrid, Sparkle } from "@/components/marketing/decor";
import { ContributionGraphVisual, VisualFrame } from "@/components/marketing/visuals";
import {
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  GitBranch,
  Mail,
  ShieldCheck,
  Sparkle as SparkleIcon,
  Users,
} from "@/components/icons";
import { supabase, supabaseConfigured } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { profilesApi } from "@/lib/api";
import { cn } from "@/lib/utils";

/**
 * Authentication and onboarding.
 *
 * Every form validates locally and reports its outcome plainly. Where a service
 * is not configured, the page says so instead of inventing a session.
 */

const asidePoints = [
  { icon: GitBranch, text: "Repository activity placed in real project context" },
  { icon: Users, text: "One record per person, not a single group average" },
  { icon: ShieldCheck, text: "Every indicator shows how it was produced" },
];

function Alert({ tone, children }: { tone: "error" | "success" | "info"; children: ReactNode }) {
  const styles = {
    error: "border-danger/40 bg-danger/10 text-foreground",
    success: "border-success/40 bg-success/10 text-foreground",
    info: "border-warning/40 bg-warning/10 text-foreground",
  } as const;
  return (
    <div className={cn("rounded-xl border p-3 text-sm", styles[tone])} role={tone === "error" ? "alert" : "status"} aria-live="polite">
      {children}
    </div>
  );
}

function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="relative isolate">
        <Orbs variant="soft" />
        <DotGrid />
        <div className="mx-auto grid max-w-5xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-center lg:py-24">
          <aside className="hidden animate-fade-up lg:block">
            <span className="inline-flex items-center gap-2 rounded-md border border-border bg-card/60 px-3 py-1 text-xs text-muted-foreground">
              <Sparkle className="h-3.5 w-3.5" />
              Evidence-based contribution tracking
            </span>
            <h2 className="mt-6 font-display text-3xl font-semibold tracking-tight">
              The record should follow the work.
            </h2>
            <p className="mt-4 max-w-md text-muted-foreground">
              ChainedLens keeps commits, tasks, documents and responsibilities in one reviewable history that anyone can
              audit.
            </p>
            <ul className="mt-8 space-y-4">
              {asidePoints.map((point) => (
                <li key={point.text} className="flex items-start gap-3">
                  <IconFrame className="h-9 w-9">
                    <point.icon className="h-4 w-4" />
                  </IconFrame>
                  <span className="pt-2 text-sm text-muted-foreground">{point.text}</span>
                </li>
              ))}
            </ul>
            <div className="mt-10">
              <VisualFrame label="Contribution map">
                <ContributionGraphVisual />
              </VisualFrame>
            </div>
          </aside>

          <div className="animate-fade-up rounded-3xl border border-border bg-card/60 p-6 sm:p-8">
            <h1 className="font-display text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{description}</p>
            {!supabaseConfigured && (
              <div className="mt-5">
                <Alert tone="info">
                  Supabase Auth is not configured. Add <code>VITE_SUPABASE_URL</code> and{" "}
                  <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>. This form will not invent a session.
                </Alert>
              </div>
            )}
            <div className="mt-6">{children}</div>
            {footer && <div className="mt-6 text-sm text-muted-foreground">{footer}</div>}
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function PasswordField({
  label,
  value,
  onChange,
  autoComplete,
  placeholder = "Password",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  placeholder?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <Field label={label}>
      <div className="relative">
        <Input
          type={visible ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          placeholder={placeholder}
          className="pr-11"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute right-1.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </Field>
  );
}

export function SignInPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    if (!supabase) {
      setError("Authentication is unavailable until Supabase credentials are provided.");
      return;
    }
    setPending(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    setPending(false);
    if (signInError) {
      setError(signInError.message);
      return;
    }
    setSuccess("Signed in. Opening your workspace.");
  }

  return (
    <AuthShell
      title="Welcome back"
      description="Sign in to continue building your contribution record."
      footer={
        <>
          New to ChainedLens? <Link to="/signup" className="link-underline text-accent">Create an account</Link>
        </>
      }
    >
      <form className="space-y-4" onSubmit={onSubmit} noValidate>
        <Field label="Email">
          <Input
            type="email"
            required
            placeholder="you@university.edu"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <PasswordField label="Password" value={password} onChange={setPassword} autoComplete="current-password" />

        <div className="flex items-center justify-between">
          <Link to="/forgot-password" className="link-underline text-xs text-muted-foreground">
            Forgot password?
          </Link>
        </div>

        {error && <Alert tone="error">{error}</Alert>}
        {success && (
          <Alert tone="success">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-success" />
              {success}
            </span>
          </Alert>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </AuthShell>
  );
}

export function SignUpPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    if (!supabase) {
      setError("Registration is unavailable until Supabase credentials are provided.");
      return;
    }
    if (password.length < 8) {
      setError("Choose a password of at least eight characters.");
      return;
    }
    setPending(true);
    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, requested_role: "student" },
        emailRedirectTo: `${window.location.origin}/verify-email`,
      },
    });
    setPending(false);
    if (signUpError) {
      setError(signUpError.message);
      return;
    }
    setSuccess("Account created. Check your email to confirm the address before signing in.");
  }

  return (
    <AuthShell
      title="Create your account"
      description="Start a record for your project, your team or your course."
      footer={
        <>
          Already registered? <Link to="/login" className="link-underline text-accent">Sign in</Link>
        </>
      }
    >
      <form className="space-y-4" onSubmit={onSubmit} noValidate>
        <Field label="Full name">
          <Input
            required
            placeholder="Your full name"
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </Field>
        <Field label="Email">
          <Input
            type="email"
            required
            placeholder="you@university.edu"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <PasswordField
          label="Password"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          placeholder="At least 8 characters"
        />
        <p className="text-xs text-muted-foreground">
          New accounts start as students. Faculty and administrator access is granted by an existing administrator.
        </p>

        {error && <Alert tone="error">{error}</Alert>}
        {success && (
          <Alert tone="success">
            <span className="inline-flex items-center gap-2">
              <Mail className="h-4 w-4 text-success" />
              {success}
            </span>
          </Alert>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? "Creating account…" : "Create account"}
        </Button>
      </form>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setMessage(null);
    if (!supabase) {
      setMessage("Password reset requires Supabase Auth configuration.");
      return;
    }
    setPending(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setPending(false);
    setMessage(error ? error.message : "If an account exists for that address, a reset link is on its way.");
  }

  return (
    <AuthShell
      title="Reset your password"
      description="Enter the email on your account and we will send a reset link."
      footer={
        <>
          Remembered it? <Link to="/login" className="link-underline text-accent">Back to sign in</Link>
        </>
      }
    >
      <form className="space-y-4" onSubmit={onSubmit} noValidate>
        <Field label="Email">
          <Input
            type="email"
            required
            placeholder="you@university.edu"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        {message && <Alert tone="info">{message}</Alert>}
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? "Sending…" : "Send reset link"}
        </Button>
      </form>
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setMessage(null);
    if (!supabase) {
      setMessage("Password reset requires Supabase Auth configuration.");
      return;
    }
    if (password.length < 8) {
      setMessage("Choose a password of at least eight characters.");
      return;
    }
    setPending(true);
    const { error } = await supabase.auth.updateUser({ password });
    setPending(false);
    setMessage(error ? error.message : "Password updated. You can sign in with the new password.");
  }

  return (
    <AuthShell
      title="Set a new password"
      description="Choose a new password for your account."
      footer={
        <Link to="/login" className="link-underline text-accent">
          Return to sign in
        </Link>
      }
    >
      <form className="space-y-4" onSubmit={onSubmit} noValidate>
        <PasswordField
          label="New password"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          placeholder="At least 8 characters"
        />
        {message && <Alert tone="info">{message}</Alert>}
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? "Updating…" : "Update password"}
        </Button>
      </form>
    </AuthShell>
  );
}

export function VerifyEmailPage() {
  const { session } = useAuth();
  return (
    <AuthShell
      title="Confirm your email"
      description="We sent a confirmation link. Opening it verifies your address and returns you here."
      footer={
        <>
          Already confirmed? <Link to="/login" className="link-underline text-accent">Sign in</Link>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-2xl border border-border bg-background/40 p-4">
          <IconFrame className="h-10 w-10">
            <Mail className="h-5 w-5" />
          </IconFrame>
          <div className="text-sm text-muted-foreground">
            <p className="font-medium text-foreground">Check your inbox</p>
            <p className="mt-1">
              Follow the link in the email to confirm your address. If it has not arrived, check spam or request another
              from the sign up page.
            </p>
          </div>
        </div>

        {session ? (
          <Alert tone="success">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-success" />
              Your email is confirmed. Continue to finish setting up your profile.
            </span>
          </Alert>
        ) : (
          <Alert tone="info">Waiting for confirmation. This page updates once your email is verified.</Alert>
        )}

        <Link to="/onboarding" className="block">
          <Button size="lg" className="w-full" disabled={!session}>
            Continue to onboarding
          </Button>
        </Link>
      </div>
    </AuthShell>
  );
}

export function OnboardingPage() {
  const { session, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [course, setCourse] = useState(profile?.course ?? "");
  const [enrollment, setEnrollment] = useState(profile?.enrollment_number ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    if (!session) {
      setError("Sign in first, then complete your profile.");
      return;
    }
    setPending(true);
    try {
      await profilesApi.update({
        full_name: fullName.trim() || undefined,
        course: course.trim() || null,
        enrollment_number: enrollment.trim() || null,
      });
      await refreshProfile();
      setSaved(true);
      navigate("/app/dashboard");
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Could not save your profile.");
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthShell
      title="Set up your profile"
      description="A few details help teammates and faculty recognise you. You can change everything later in settings."
      footer={
        <Link to="/app/dashboard" className="link-underline text-muted-foreground">
          Skip for now
        </Link>
      }
    >
      <form className="space-y-4" onSubmit={onSubmit} noValidate>
        <Field label="Full name">
          <Input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your full name"
            autoComplete="name"
          />
        </Field>
        <Field label="Course or programme">
          <Input
            value={course}
            onChange={(e) => setCourse(e.target.value)}
            placeholder="For example, BSc Computer Science"
          />
        </Field>
        <Field label="Enrollment number">
          <Input
            value={enrollment}
            onChange={(e) => setEnrollment(e.target.value)}
            placeholder="Optional, provided by your institution"
          />
        </Field>

        <div className="flex items-start gap-3 rounded-2xl border border-border bg-background/40 p-4 text-sm text-muted-foreground">
          <SparkleIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          <p>
            Your role is set when you register and can only be changed by an administrator. Faculty accounts review
            projects; student accounts build them.
          </p>
        </div>

        {error && <Alert tone="error">{error}</Alert>}
        {saved && (
          <Alert tone="success">
            <span className="inline-flex items-center gap-2">
              <Check className="h-4 w-4 text-success" />
              Profile saved. Opening your dashboard.
            </span>
          </Alert>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? "Saving…" : "Save and continue"}
        </Button>
      </form>
    </AuthShell>
  );
}
