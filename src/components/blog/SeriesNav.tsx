import { ArrowLeft, ArrowRight } from "lucide-react";
import { PostCardLink } from "@/components/PostCardLink";
import { seriesPosition, type SeriesNav as SeriesNavData, type Surface } from "@/content/content";
import { cn } from "@/lib/utils";

const stepLink =
  "group flex flex-col gap-1 rounded-xl border border-border bg-background p-4 transition-colors hover:border-primary";

/**
 * The series box at the end of a post: every part in order (the current one
 * marked), plus previous and next links.
 */
export const SeriesNav = ({ nav, surface }: { nav: SeriesNavData; surface: Surface }) => (
  <nav id="series" aria-labelledby="series-heading" className="mt-14 scroll-mt-24 rounded-2xl border border-border bg-card p-6 md:p-7">
    <p className="font-mono text-xs uppercase tracking-[0.06em] text-primary">Series · {seriesPosition(nav)}</p>
    <h2 id="series-heading" className="mt-2 text-xl font-semibold tracking-tight">
      {nav.series.title}
    </h2>
    {nav.series.description && <p className="mt-1.5 text-sm text-muted-foreground">{nav.series.description}</p>}

    <ol className="mt-5 flex flex-col gap-2.5">
      {nav.parts.map((part, i) => (
        <li key={`${part.category}/${part.slug}`} className="flex gap-3 text-[0.9375rem] leading-snug">
          <span className="w-5 shrink-0 text-right font-mono text-xs leading-6 text-muted-foreground">{i + 1}</span>
          {i === nav.index ? (
            <span aria-current="page" className="font-semibold text-foreground">
              {part.title}
            </span>
          ) : (
            <PostCardLink post={part} surface={surface} className="text-foreground transition-colors hover:text-primary">
              {part.title}
              {part.externalUrl && <span className="text-muted-foreground"> ↗</span>}
            </PostCardLink>
          )}
        </li>
      ))}
    </ol>

    {(nav.previous || nav.next) && (
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {nav.previous && (
          <PostCardLink post={nav.previous} surface={surface} className={stepLink}>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" /> Previous
            </span>
            <span className="font-medium leading-snug text-foreground transition-colors group-hover:text-primary">
              {nav.previous.title}
            </span>
          </PostCardLink>
        )}
        {nav.next && (
          <PostCardLink post={nav.next} surface={surface} className={cn(stepLink, "sm:col-start-2 sm:items-end sm:text-right")}>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              Next <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </span>
            <span className="font-medium leading-snug text-foreground transition-colors group-hover:text-primary">
              {nav.next.title}
            </span>
          </PostCardLink>
        )}
      </div>
    )}
  </nav>
);
