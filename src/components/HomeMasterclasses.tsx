import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Github } from "lucide-react";
import { ArrowLink } from "@/components/site/ArrowLink";
import { SectionHeader } from "@/components/site/SectionHeader";
import { LAKEHOUSE_MASTERCLASS as LAKEHOUSE } from "@/content/lakehouse-masterclass";
import {
  BOOK_URL as SPARK_BOOK_URL,
  PARTS as SPARK_PARTS,
  REPO_URL as SPARK_REPO_URL,
  SLUG as SPARK_SLUG,
  SPARK_VERSION,
  TAGLINE as SPARK_TAGLINE,
  TITLE as SPARK_TITLE,
} from "@/content/spark-masterclass";

const sparkChapterCount = SPARK_PARTS.reduce((total, part) => total + part.chapters.length, 0);
const sparkHighlights = SPARK_PARTS.slice(1, 9).map((part) => part.title);

const chipClass = "rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground";
const primaryButtonClass =
  "inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90";
const secondaryButtonClass =
  "inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-semibold transition-colors hover:border-primary";

/** The two free, open source masterclasses, as the homepage's main way to start learning. */
export const HomeMasterclasses = () => (
  <section id="masterclasses" aria-labelledby="home-masterclasses-heading" className="container py-20 md:py-24">
    <SectionHeader
      className="mb-10"
      eyebrow="Free masterclasses"
      title="Learn it by building it."
      titleId="home-masterclasses-heading"
      description="Two open source courses written by the community. Everything runs on a laptop, and every result comes with the code behind it."
      action={<ArrowLink to="/learn/getting-started">New to the stack? Five-minute intros</ArrowLink>}
    />
    <div className="grid gap-6 lg:grid-cols-2">
      <article className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-card">
        <img
          src={LAKEHOUSE.bannerSrc}
          alt="Pixel-art Lakehouse Academy by a lake, with study centers for Apache Iceberg, Unity Catalog, Spark and Airflow"
          loading="lazy"
          className="aspect-[1024/434] w-full object-cover"
        />
        <div className="flex flex-1 flex-col p-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            {LAKEHOUSE.chapterCount} chapters · runs on one machine
          </p>
          <h3 className="mt-2 text-2xl font-semibold tracking-tight">{LAKEHOUSE.title}</h3>
          <p className="text-sm font-medium text-muted-foreground">{LAKEHOUSE.subtitle}</p>
          <p className="mt-3 leading-relaxed text-muted-foreground">{LAKEHOUSE.description}</p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {LAKEHOUSE.stack.map((tool) => (
              <li key={tool} className={chipClass}>
                {tool}
              </li>
            ))}
          </ul>
          <div className="mt-auto flex flex-wrap gap-3 pt-6">
            <a href={LAKEHOUSE.courseUrl} target="_blank" rel="noopener noreferrer" className={primaryButtonClass}>
              Start the course <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </a>
            <a href={LAKEHOUSE.repoUrl} target="_blank" rel="noopener noreferrer" className={secondaryButtonClass}>
              <Github aria-hidden="true" className="h-4 w-4" /> GitHub
            </a>
          </div>
        </div>
      </article>

      <article className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-card">
        <div className="relative flex aspect-[1024/434] w-full flex-col justify-end overflow-hidden bg-hero-gradient p-6 text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-blue-500/30 blur-3xl"
          />
          <div className="relative flex items-end gap-6">
            <div>
              <p className="text-5xl font-bold tracking-tight md:text-6xl">{sparkChapterCount}</p>
              <p className="text-sm text-white/70">chapters</p>
            </div>
            <div>
              <p className="text-5xl font-bold tracking-tight md:text-6xl">{SPARK_PARTS.length}</p>
              <p className="text-sm text-white/70">parts</p>
            </div>
            <div>
              <p className="text-5xl font-bold tracking-tight md:text-6xl">{SPARK_VERSION}</p>
              <p className="text-sm text-white/70">Apache Spark</p>
            </div>
          </div>
        </div>
        <div className="flex flex-1 flex-col p-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Online book · runnable code and saved output
          </p>
          <h3 className="mt-2 text-2xl font-semibold tracking-tight">{SPARK_TITLE}</h3>
          <p className="text-sm font-medium text-muted-foreground">{SPARK_TAGLINE}</p>
          <p className="mt-3 leading-relaxed text-muted-foreground">
            Follow Spark below the API: how a DataFrame becomes a plan, where Python code runs, what stateful
            streaming keeps, and how the same engine behaves on a laptop and in production.
          </p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {sparkHighlights.map((title) => (
              <li key={title} className={chipClass}>
                {title}
              </li>
            ))}
          </ul>
          <div className="mt-auto flex flex-wrap gap-3 pt-6">
            <Link to={SPARK_SLUG} className={primaryButtonClass}>
              <BookOpen aria-hidden="true" className="h-4 w-4" /> Browse the chapters
            </Link>
            <a href={SPARK_BOOK_URL} target="_blank" rel="noopener noreferrer" className={secondaryButtonClass}>
              Read the book
            </a>
            <a href={SPARK_REPO_URL} target="_blank" rel="noopener noreferrer" className={secondaryButtonClass}>
              <Github aria-hidden="true" className="h-4 w-4" /> GitHub
            </a>
          </div>
        </div>
      </article>
    </div>
  </section>
);
