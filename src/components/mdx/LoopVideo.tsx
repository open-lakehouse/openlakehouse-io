import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

type LoopVideoProps = {
  /** MP4 (H.264) file, imported in the MDX. */
  src: string;
  /** First frame, shown until the video loads and kept for reduced-motion readers. */
  poster?: string;
  /** Accessible name for the animation; a GIF's alt text carries over unchanged. */
  alt: string;
  caption?: string;
};

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/**
 * A looping animation shipped as video instead of GIF: the same motion at a
 * fraction of the bytes. Plays muted and inline. Readers who prefer reduced
 * motion start on the poster frame, and a button pauses the loop for everyone
 * (looping motion has to be stoppable).
 */
export const LoopVideo = ({ src, poster, alt, caption }: LoopVideoProps) => {
  const video = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const query = window.matchMedia(REDUCED_MOTION);
    const sync = () => setPaused(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    if (paused) {
      el.pause();
    } else {
      // Autoplay can be refused (e.g. low-power mode); the poster stays up.
      el.play().catch(() => undefined);
    }
  }, [paused]);

  return (
    <figure className="not-prose my-8">
      <div className="relative overflow-hidden rounded-xl border border-border bg-secondary">
        <video
          ref={video}
          src={src}
          poster={poster}
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          role="img"
          aria-label={alt}
          className="h-auto w-full"
        />
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Play animation" : "Pause animation"}
          className={cn(
            "absolute bottom-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-full",
            "border border-border bg-background/90 text-foreground shadow-card transition-colors",
            "hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          )}
        >
          {paused ? <Play className="h-4 w-4 ml-0.5" fill="currentColor" /> : <Pause className="h-4 w-4" fill="currentColor" />}
        </button>
      </div>
      {caption && <figcaption className="mt-3 text-center text-sm italic text-muted-foreground">{caption}</figcaption>}
    </figure>
  );
};
