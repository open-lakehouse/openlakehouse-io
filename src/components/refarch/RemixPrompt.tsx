import { ArrowDown } from "lucide-react";
import { DISCUSSION_ID } from "@/components/Discussion";
import { buttonVariants } from "@/components/ui/button";

/** Points readers at the thread; reactions there are the "we run this" signal. */
export const RemixPrompt = () => (
  <section aria-labelledby="remix-heading" className="container pb-12 md:pb-16">
    <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-6 md:flex-row md:items-center md:justify-between">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">Builds &amp; remixes</p>
        <h2 id="remix-heading" className="mt-2 text-lg font-semibold tracking-tight">
          Running this in production? Share your variant or war story
        </h2>
        <p className="mt-1 text-muted-foreground">
          Tell us what you changed and what broke. React to the thread if you run this architecture as it is.
        </p>
      </div>
      <a href={`#${DISCUSSION_ID}`} className={buttonVariants({ className: "shrink-0" })}>
        Jump to the discussion <ArrowDown className="h-4 w-4" />
      </a>
    </div>
  </section>
);
