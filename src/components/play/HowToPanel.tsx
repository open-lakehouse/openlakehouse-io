import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";

export function HowToPanel({ onClose }: { onClose: () => void }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);

  return (
    <section aria-labelledby="dock-help-title" className="rounded-lg border border-border bg-card p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <h2 id="dock-help-title" ref={headingRef} tabIndex={-1} className="text-lg font-semibold outline-none">
          How to play
        </h2>
        <Button variant="ghost" size="sm" onClick={onClose}>
          Close
        </Button>
      </div>
      <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-foreground">
        <li>Cast with Space, or tap the water.</li>
        <li>Wait for the bobber to dip. Pressing early scares the fish off.</li>
        <li>Press once to hook it, then hold Space (or press and hold on touch) to lift the marker.</li>
        <li>Keep the marker inside the green band until the progress bar fills. Let go to sink.</li>
        <li>Most catches are securables or clean records and go straight into the journal.</li>
        <li>Dirty data opens a quick check: pick the two malformed values, then clean it up.</li>
      </ol>
      <p className="mt-4 text-sm text-muted-foreground">
        Keys: Space casts and reels, P pauses, J opens the journal, H shows this panel, Escape closes a panel.
        Reduced-motion settings slow the band and stop the water animation.
      </p>
    </section>
  );
}
