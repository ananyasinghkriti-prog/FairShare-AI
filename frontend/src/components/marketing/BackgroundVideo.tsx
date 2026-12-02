import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/components/motion";
import { cn } from "@/lib/utils";

/**
 * Ambient background clip.
 *
 * The clip is treated as a moving texture rather than content: it is scaled up,
 * desaturated and heavily scrimmed, so it reads as quiet atmosphere and never
 * competes with the copy or the product interface. A static gradient sits
 * underneath at all times, so the layout looks intentional before the clip
 * loads, if it fails, and for visitors who prefer reduced motion.
 *
 * Swap the clip by changing AMBIENT_VIDEO_URL. Any slow, low-contrast loop
 * works, because colour is removed and the scrim controls the final density.
 */
export const AMBIENT_VIDEO_URL =
  "https://videos.pexels.com/video-files/1093662/1093662-hd_1280_720_30fps.mp4";

function AmbientVideo({
  density,
  scrim,
  className,
  position,
}: {
  density: number;
  scrim: string;
  className?: string;
  position: "absolute" | "fixed";
}) {
  const reduced = usePrefersReducedMotion();
  const ref = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduced) {
      el.pause();
      return;
    }
    const played = el.play();
    if (played) void played.catch(() => setFailed(true));
  }, [reduced]);

  return (
    <div aria-hidden className={cn(position, "inset-0 -z-10 overflow-hidden", className)}>
      {/* Static ambient wash: the always-present fallback and the accent tint. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 50% 0%, hsl(var(--accent) / 0.14), transparent 62%)",
        }}
      />

      {/* The clip, desaturated and softened so it never reads as literal footage. */}
      {!reduced && !failed && (
        <video
          ref={ref}
          className="absolute left-1/2 top-1/2 hidden h-[130%] w-[130%] -translate-x-1/2 -translate-y-1/2 object-cover blur-2xl saturate-0 md:block"
          style={{ opacity: density }}
          src={AMBIENT_VIDEO_URL}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          onError={() => setFailed(true)}
        />
      )}

      <div className={cn("absolute inset-0", scrim)} />
    </div>
  );
}

/**
 * Full-page ambient background. Mounted once at the app root and shared by every
 * route, so the whole site sits on the same moving surface. The shell that hosts
 * page content must stay transparent for this to show through.
 */
export function GlobalBackground() {
  return <AmbientVideo position="fixed" density={0.4} scrim="bg-background/75" className="bg-background" />;
}

/** Section-scoped ambient background for a single band of a page. */
export function BackgroundVideo({ className, density = 0.5 }: { className?: string; density?: number }) {
  return (
    <AmbientVideo
      position="absolute"
      density={density}
      scrim="bg-gradient-to-b from-background/70 via-background/80 to-background"
      className={className}
    />
  );
}
