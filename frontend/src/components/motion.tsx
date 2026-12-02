import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronDown, MessageSquare } from "@/components/icons";
import { cn } from "@/lib/utils";

/* --------------------------------------------------------------------------
   Shared hooks
   -------------------------------------------------------------------------- */

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [query]);

  return matches;
}

/** True when the visitor asks the system to minimise motion. */
export function usePrefersReducedMotion() {
  return useMediaQuery("(prefers-reduced-motion: reduce)");
}

/** True on touch devices. Custom cursors and magnetic drag are skipped there. */
export function useIsCoarsePointer() {
  return useMediaQuery("(hover: none), (pointer: coarse)");
}

/* --------------------------------------------------------------------------
   Reveal on scroll
   -------------------------------------------------------------------------- */

/** Reveals its children once they scroll into view. */
export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -60px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={cn("reveal", visible && "is-visible", className)}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}

/* --------------------------------------------------------------------------
   Text reveal for important headings
   -------------------------------------------------------------------------- */

/** Rises each word of a heading into place once it enters the viewport. */
export function TextReveal({
  text,
  className,
  delay = 0,
}: {
  text: string;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.4 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const words = text.split(" ");

  return (
    <span ref={ref} className={className}>
      {words.map((word, index) => {
        const animate = visible && !reduced;
        return (
          <span key={`${word}-${index}`} className="inline-block">
            <span
              className={cn("inline-block", !reduced && !visible && "opacity-0", animate && "animate-text-rise")}
              style={animate ? { animationDelay: `${delay + index * 45}ms` } : undefined}
            >
              {word}
            </span>
            {index < words.length - 1 ? "\u00A0" : null}
          </span>
        );
      })}
    </span>
  );
}

/* --------------------------------------------------------------------------
   Magnetic CTA wrapper (desktop, fine pointer only)
   -------------------------------------------------------------------------- */

export function Magnetic({
  children,
  className,
  strength = 10,
}: {
  children: ReactNode;
  className?: string;
  strength?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const disabled = usePrefersReducedMotion() || useIsCoarsePointer();

  function handleMove(event: ReactMouseEvent<HTMLDivElement>) {
    if (disabled) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const offsetX = event.clientX - (rect.left + rect.width / 2);
    const offsetY = event.clientY - (rect.top + rect.height / 2);
    el.style.transform = `translate3d(${(offsetX / rect.width) * strength}px, ${
      (offsetY / rect.height) * strength
    }px, 0)`;
  }

  function reset() {
    const el = ref.current;
    if (el) el.style.transform = "";
  }

  return (
    <div
      ref={ref}
      className={cn("magnetic inline-flex", className)}
      onMouseMove={handleMove}
      onMouseLeave={reset}
    >
      {children}
    </div>
  );
}

/* --------------------------------------------------------------------------
   Scroll progress indicator
   -------------------------------------------------------------------------- */

export function ScrollProgress() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const progress = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      el.style.transform = `scaleX(${progress})`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return <div ref={ref} className="scroll-progress" aria-hidden style={{ transform: "scaleX(0)" }} />;
}

/* --------------------------------------------------------------------------
   Custom cursor (desktop, fine pointer only)
   -------------------------------------------------------------------------- */

export function Cursor() {
  const disabled = usePrefersReducedMotion() || useIsCoarsePointer();
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (disabled) return;
    const ring = ringRef.current;
    if (!ring) return;

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let ringX = mouseX;
    let ringY = mouseY;
    let frame = 0;
    let ready = false;

    const onMove = (event: MouseEvent) => {
      mouseX = event.clientX;
      mouseY = event.clientY;
      if (!ready) {
        ringX = mouseX;
        ringY = mouseY;
        ring.classList.add("is-ready");
        ready = true;
      }
    };
    const loop = () => {
      ringX += (mouseX - ringX) * 0.22;
      ringY += (mouseY - ringY) * 0.22;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      frame = requestAnimationFrame(loop);
    };
    const onOver = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const hot = Boolean(
        target?.closest("a, button, input, textarea, select, label, [role='button'], [data-cursor]"),
      );
      ring.classList.toggle("is-hot", hot);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseover", onOver, { passive: true });
    frame = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseover", onOver);
      cancelAnimationFrame(frame);
    };
  }, [disabled]);

  if (disabled) return null;

  return <div ref={ringRef} className="cursor-ring" aria-hidden />;
}

/* --------------------------------------------------------------------------
   Subtle parallax
   -------------------------------------------------------------------------- */

export function Parallax({
  children,
  className,
  speed = 0.06,
}: {
  children: ReactNode;
  className?: string;
  speed?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const distance = rect.top + rect.height / 2 - window.innerHeight / 2;
      const offset = Math.max(-40, Math.min(40, distance * -speed));
      el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [reduced, speed]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/* --------------------------------------------------------------------------
   Animated accordion
   -------------------------------------------------------------------------- */

export type AccordionItem = { question: string; answer: ReactNode };

export function Accordion({ items, className }: { items: AccordionItem[]; className?: string }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className={cn("divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card", className)}>
      {items.map((item, index) => {
        const isOpen = openIndex === index;
        return (
          <div key={item.question}>
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : index)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors duration-150 ease-smooth hover:bg-muted/50"
            >
              <span className="text-sm font-medium">{item.question}</span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-smooth",
                  isOpen && "rotate-180",
                )}
              />
            </button>
            <div className="accordion-panel" data-open={isOpen}>
              <div>
                <div className="px-5 pb-4 text-sm leading-relaxed text-muted-foreground">{item.answer}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* --------------------------------------------------------------------------
   Branded skeleton loaders
   -------------------------------------------------------------------------- */

export function Skeleton({ className, style }: { className?: string; style?: CSSProperties }) {
  return <div className={cn("skeleton h-4 w-full", className)} style={style} aria-hidden />;
}

/** A card-shaped skeleton used while a data region loads. */
export function SkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <Skeleton className="h-4 w-1/3" />
      <div className="mt-4 space-y-2.5">
        {Array.from({ length: lines }).map((_, index) => (
          <Skeleton key={index} className={index === lines - 1 ? "h-3 w-2/3" : "h-3 w-full"} />
        ))}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------
   Floating contact affordance
   -------------------------------------------------------------------------- */

export function FloatingContact() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 640);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <Link
      to="/contact"
      aria-label="Contact ChainedLens"
      className={cn(
        "fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ease-smooth hover:border-accent/50 hover:text-accent",
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0",
      )}
    >
      <MessageSquare className="h-4 w-4 text-accent" />
      <span className="hidden sm:inline">Contact</span>
    </Link>
  );
}

/* --------------------------------------------------------------------------
   Route-level helpers
   -------------------------------------------------------------------------- */

/** Resets scroll position on navigation without fighting the smooth-scroll CSS. */
export function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    const html = document.documentElement;
    const previous = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    html.style.scrollBehavior = previous;
  }, [pathname]);

  return null;
}

/** Fades each route in. Opacity only, so fixed-position chrome is unaffected. */
export function PageTransition({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <div key={pathname} className="animate-page-in">
      {children}
    </div>
  );
}
