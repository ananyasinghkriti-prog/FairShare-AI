import { Link } from "react-router-dom";
import { Logo } from "@/components/Logo";
import { ArrowTrail } from "@/components/marketing/decor";

const columns = [
  {
    title: "Product",
    links: [
      { to: "/features", label: "Features" },
      { to: "/how-it-works", label: "How it works" },
      { to: "/pricing", label: "Pricing" },
    ],
  },
  {
    title: "Audience",
    links: [
      { to: "/students", label: "For students" },
      { to: "/faculty", label: "For faculty" },
      { to: "/about", label: "About" },
    ],
  },
  {
    title: "Get in touch",
    links: [
      { to: "/contact", label: "Contact" },
      { to: "/signup", label: "Create an account" },
      { to: "/login", label: "Sign in" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="relative isolate overflow-hidden border-t border-border bg-card/40">
      <div className="dot-grid pointer-events-none absolute inset-0 opacity-40" />
      <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-xs text-sm text-muted-foreground">
            Evidence-based contribution records for college group projects. Quality over commit count, always.
          </p>
          <Link to="/signup" className="group inline-flex items-center gap-1.5 text-sm font-medium text-accent">
            Start a project
            <ArrowTrail />
          </Link>
        </div>

        {columns.map((column) => (
          <div key={column.title}>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {column.title}
            </p>
            <ul className="space-y-2.5 text-sm">
              {column.links.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="text-muted-foreground transition-colors hover:text-foreground">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="relative border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} ChainedLens. Contribution scores support decisions, they are not grades.</p>
          <p>Built for students, teams and faculty.</p>
        </div>
      </div>
    </footer>
  );
}
