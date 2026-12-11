import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { LEARNING_PATHS } from "@/content/learning-paths";

// Visual progress is a numbered track: each step is a node, joined by a rail that
// runs down the side on mobile and across the top on wider screens.
export const LearningPaths = () => (
  <section className="container pt-20 md:pt-24" aria-labelledby="learning-paths-heading">
    <div className="max-w-2xl mb-10">
      <p className="text-sm font-medium uppercase tracking-widest text-primary">Learning paths</p>
      <h2 id="learning-paths-heading" className="mt-3 text-3xl md:text-5xl font-semibold tracking-tight">
        Pick a path and follow it in order.
      </h2>
      <p className="mt-4 text-muted-foreground text-lg leading-relaxed">
        Each path starts with the concept you need, then moves to something you can build, then to the shape it takes in production.
      </p>
    </div>
    <div className="grid gap-6 lg:grid-cols-3">
      {LEARNING_PATHS.map((path) => (
        <article key={path.id} aria-labelledby={`path-${path.id}`} className="rounded-2xl border border-border bg-card p-6 shadow-card">
          <h3 id={`path-${path.id}`} className="text-xl font-semibold tracking-tight">
            {path.title}
          </h3>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{path.audience}</p>
          <ol className="mt-6 flex flex-col">
            {path.steps.map((step, i) => {
              return (
                <li key={step.to} className="relative flex gap-4 pb-6 last:pb-0">
                  {i < path.steps.length - 1 && <span aria-hidden="true" className="absolute left-[15px] top-8 bottom-0 w-px bg-border" />}
                  <span
                    aria-hidden="true"
                    className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold text-primary ring-1 ring-primary"
                  >
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <Link to={step.to} className="group inline-flex items-center gap-1.5 font-medium hover:text-primary transition-colors">
                      <span className="sr-only">Step {i + 1}: </span>
                      {step.title}
                      <ArrowRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                    </Link>
                    <p className="mt-1 text-sm text-muted-foreground leading-relaxed">{step.note}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </article>
      ))}
    </div>
  </section>
);
