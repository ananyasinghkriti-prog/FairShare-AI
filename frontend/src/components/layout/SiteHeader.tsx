import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/contexts/ThemeContext";
import { ChevronDown, Menu, Moon, Sun, X } from "@/components/icons";
import { Magnetic } from "@/components/motion";
import { cn } from "@/lib/utils";

type LeafLink = { to: string; label: string; end?: boolean };
type NavEntry = { label: string; to?: string; end?: boolean; items?: LeafLink[] };

const nav: NavEntry[] = [
  { label: "Home", to: "/", end: true },
  { label: "Features", to: "/features" },
  { label: "How it works", to: "/how-it-works" },
  {
    label: "Solutions",
    items: [
      { to: "/students", label: "For students" },
      { to: "/faculty", label: "For faculty" },
    ],
  },
  { label: "Pricing", to: "/pricing" },
  {
    label: "Company",
    items: [
      { to: "/about", label: "About" },
      { to: "/contact", label: "Contact" },
    ],
  },
];

const mobileLinks: LeafLink[] = [
  { to: "/", label: "Home", end: true },
  { to: "/features", label: "Features" },
  { to: "/how-it-works", label: "How it works" },
  { to: "/students", label: "For students" },
  { to: "/faculty", label: "For faculty" },
  { to: "/pricing", label: "Pricing" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

export function SiteHeader() {
  const { theme, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);
  const closeTimer = useRef<number | null>(null);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
    setMenu(null);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenu(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function openMenu(label: string) {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    setMenu(label);
  }

  function scheduleClose() {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setMenu(null), 120);
  }

  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b backdrop-blur-xl backdrop-saturate-150 transition-colors duration-300 ease-smooth",
        scrolled || open ? "border-border/70 bg-background/70" : "border-transparent bg-background/35",
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" aria-label="ChainedLens home" className="shrink-0 transition-opacity duration-150 hover:opacity-90">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Primary">
          {nav.map((entry) => {
            const isActive = entry.items
              ? entry.items.some((item) => location.pathname.startsWith(item.to))
              : entry.to === "/"
                ? location.pathname === "/"
                : entry.to !== undefined && location.pathname.startsWith(entry.to);

            if (!entry.items) {
              return (
                <NavLink
                  key={entry.label}
                  to={entry.to!}
                  end={entry.end}
                  className={({ isActive: navActive }) =>
                    cn(
                      "link-underline rounded-lg px-2.5 py-2 text-sm transition-colors duration-150 ease-smooth",
                      navActive ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                    )
                  }
                >
                  {entry.label}
                </NavLink>
              );
            }

            const isOpen = menu === entry.label;
            return (
              <div
                key={entry.label}
                className="relative"
                onMouseEnter={() => openMenu(entry.label)}
                onMouseLeave={scheduleClose}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-haspopup="true"
                  onClick={() => (isOpen ? setMenu(null) : openMenu(entry.label))}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-sm transition-colors duration-150 ease-smooth",
                    isActive || isOpen ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {entry.label}
                  <ChevronDown
                    className={cn("h-3.5 w-3.5 transition-transform duration-200 ease-smooth", isOpen && "rotate-180")}
                  />
                </button>

                <div
                  className={cn(
                    "absolute left-0 top-full w-52 pt-2 transition-all duration-150 ease-smooth",
                    isOpen ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1 opacity-0",
                  )}
                >
                  <div className="overflow-hidden rounded-xl border border-border bg-card p-1">
                    {entry.items.map((item) => (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setMenu(null)}
                        className={({ isActive: childActive }) =>
                          cn(
                            "block rounded-lg px-3 py-2 text-sm transition-colors duration-150 ease-smooth",
                            childActive
                              ? "bg-muted text-foreground"
                              : "text-muted-foreground hover:bg-muted hover:text-foreground",
                          )
                        }
                      >
                        {item.label}
                      </NavLink>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={toggle} aria-label="Toggle theme">
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          <Link
            to="/login"
            className="hidden text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground sm:inline"
          >
            Sign in
          </Link>
          <Magnetic className="hidden sm:inline-flex">
            <Link to="/signup">
              <Button size="sm">Get started</Button>
            </Link>
          </Magnetic>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setOpen((value) => !value)}
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {open && (
        <div className="border-t border-border bg-background/95 backdrop-blur-xl lg:hidden">
          <nav className="mx-auto grid max-w-6xl gap-1 px-4 py-3 sm:grid-cols-2 sm:px-6" aria-label="Mobile">
            {mobileLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  cn(
                    "rounded-lg px-3 py-3 text-sm transition-colors duration-150 ease-smooth",
                    isActive ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
            <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3 sm:col-span-2 sm:flex-row">
              <Link to="/login" onClick={() => setOpen(false)} className="sm:flex-1">
                <Button variant="outline" className="w-full">
                  Sign in
                </Button>
              </Link>
              <Link to="/signup" onClick={() => setOpen(false)} className="sm:flex-1">
                <Button className="w-full">Get started</Button>
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
