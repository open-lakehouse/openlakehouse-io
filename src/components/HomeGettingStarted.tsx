import { Link } from "react-router-dom";
import { Clock, ArrowRight } from "lucide-react";
import { ArrowLink } from "@/components/site/ArrowLink";
import { SectionHeader } from "@/components/site/SectionHeader";
import { gettingStartedTopics } from "@/pages/learn/GettingStarted";

export const HomeGettingStarted = () => (
  <section id="getting-started" aria-labelledby="home-getting-started-heading" className="container py-20 md:py-24">
    <SectionHeader
      className="mb-8"
      eyebrow="Getting Started"
      title="Five-minute intros to the core projects."
      titleId="home-getting-started-heading"
      description="Short, education-first guides — the mental model you need before going deeper."
      action={<ArrowLink to="/learn/getting-started">See all</ArrowLink>}
    />
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {gettingStartedTopics.map((t) => (
        <Link
          key={t.slug}
          to={`/learn/getting-started/${t.slug}`}
          className="group rounded-2xl border border-border bg-card p-6 shadow-card hover:shadow-glow hover:-translate-y-0.5 transition-all flex flex-col"
        >
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-primary">
            <Clock className="h-3.5 w-3.5" /> 5 min
          </div>
          <h3 className="mt-3 text-lg font-semibold tracking-tight">{t.title}</h3>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{t.desc}</p>
          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary group-hover:gap-2.5 transition-all">
            Start <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>
      ))}
    </div>
  </section>
);
