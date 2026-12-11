import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, BookOpen, ExternalLink, Github } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Seo } from "@/components/Seo";
import { canonicalUrl, SITE_NAME, SITE_URL } from "@/lib/seo";
import {
  AUDIENCE,
  BANNER_SRC,
  CHAPTERS,
  CHAPTER_COUNT,
  COURSE_URL,
  DEFINITION,
  DESCRIPTION,
  LICENSE_URL,
  META_DESCRIPTION,
  REPO_URL,
  REQUIREMENTS,
  SLUG,
  STACK,
  SUBTITLE,
  TAGLINE,
  TITLE,
  chapterUrl,
} from "@/content/lakehouse-masterclass";

// ---------- JSON-LD ----------

const courseLd = {
  "@context": "https://schema.org",
  "@type": "Course",
  "@id": `${COURSE_URL}#course`,
  name: `${TITLE}: ${SUBTITLE}`,
  description: DESCRIPTION,
  url: canonicalUrl(SLUG),
  sameAs: COURSE_URL,
  inLanguage: "en",
  isAccessibleForFree: true,
  license: LICENSE_URL,
  provider: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD", category: "Free" },
  hasCourseInstance: { "@type": "CourseInstance", courseMode: "online", name: "Self-paced" },
  teaches: STACK,
  educationalLevel: "Beginner",
  hasPart: CHAPTERS.map((c) => ({
    "@type": "CreativeWork",
    name: `Chapter ${c.number}: ${c.title}`,
    url: chapterUrl(c),
    position: c.number,
  })),
  workExample: { "@type": "SoftwareSourceCode", name: `${TITLE} code`, codeRepository: REPO_URL, license: LICENSE_URL },
};

const breadcrumbLd = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: canonicalUrl("/") },
    { "@type": "ListItem", position: 2, name: "Learn", item: canonicalUrl("/learn") },
    { "@type": "ListItem", position: 3, name: TITLE, item: canonicalUrl(SLUG) },
  ],
};

// ---------- Page ----------

const LakehouseMasterclass = () => (
  <div className="min-h-screen flex flex-col">
    <Seo
      title={`${TITLE}: ${SUBTITLE}`}
      description={META_DESCRIPTION}
      path={SLUG}
      jsonLd={[courseLd, breadcrumbLd]}
    />
    <SiteHeader />
    <main className="flex-1">
      <section className="bg-brand-gradient text-primary-foreground">
        <div className="container py-20 md:py-28">
          <Link to="/learn" className="inline-flex items-center gap-1.5 text-sm text-white/80 hover:text-white mb-6">
            <ArrowLeft className="h-4 w-4" /> Learn
          </Link>
          <p className="text-sm font-medium uppercase tracking-widest text-white/80">Free masterclass</p>
          <h1 className="mt-3 text-4xl md:text-6xl font-bold tracking-tight text-white">{TITLE}</h1>
          <p className="mt-2 text-xl md:text-2xl font-medium text-white/90">{SUBTITLE}</p>
          <p className="mt-4 text-lg md:text-xl text-white/85 max-w-3xl">{TAGLINE}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href={COURSE_URL}
              className="inline-flex items-center gap-2 rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-white/90"
            >
              <BookOpen className="h-4 w-4" /> Start the course
            </a>
            <a
              href={REPO_URL}
              className="inline-flex items-center gap-2 rounded-md border border-white/40 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
            >
              <Github className="h-4 w-4" /> Code on GitHub
            </a>
          </div>
        </div>
      </section>

      <div className="container max-w-3xl pt-12">
        <img
          src={BANNER_SRC}
          alt="Pixel-art banner of the Lakehouse Masterclass course: a lakeside academy with study centers for Apache Iceberg, Unity Catalog, Spark and Airflow"
          width={1024}
          height={434}
          className="w-full rounded-2xl border border-border shadow-card"
        />
      </div>

      <article className="container py-16 md:py-20 max-w-3xl prose prose-neutral dark:prose-invert prose-headings:tracking-tight">
        <p className="lead text-lg">{DEFINITION}</p>

        <h2 id="what-you-build">What you build</h2>
        <p>{DESCRIPTION}</p>

        <h2 id="chapters">The {CHAPTER_COUNT} chapters</h2>
        <p>
          Read the chapters in order. Each one introduces a single layer, adds it to the system, and leaves a working
          layer for the next chapter to use. Each chapter title links to the chapter in the online course.
        </p>
        <ol className="not-prose my-6 space-y-2 text-sm">
          {CHAPTERS.map((c) => (
            <li key={c.slug} className="flex gap-3">
              <span className="w-10 shrink-0 text-right tabular-nums text-muted-foreground">{c.number}.</span>
              <a href={chapterUrl(c)} className="text-primary hover:underline">
                {c.title}
              </a>
            </li>
          ))}
        </ol>

        <h2 id="stack">The stack</h2>
        <p>Every service runs locally. No managed service hides the joins between the layers.</p>
        <ul className="not-prose my-4 flex flex-wrap gap-2">
          {STACK.map((tool) => (
            <li key={tool} className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
              {tool}
            </li>
          ))}
        </ul>

        <h2 id="requirements">Requirements</h2>
        <p>{AUDIENCE}</p>
        <ul>
          {REQUIREMENTS.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>

        <h2 id="keep-going">Keep going</h2>
        <ul className="not-prose space-y-2">
          <li>
            <Link to="/reference-architectures" className="inline-flex items-center gap-1.5 text-primary hover:underline">
              Reference architectures for open source data engineering <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </li>
          <li>
            <Link to="/spark-masterclass" className="inline-flex items-center gap-1.5 text-primary hover:underline">
              Spark Masterclass: an open online book on Apache Spark 4.3 <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </li>
          <li>
            <Link to="/agentic-data-engineering" className="inline-flex items-center gap-1.5 text-primary hover:underline">
              Agentic data engineering <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </li>
        </ul>

        <h2 id="links">Links</h2>
        <ul className="not-prose space-y-2">
          {[
            { label: "Build Your First Open Lakehouse (online course)", href: COURSE_URL },
            { label: "Source and textbook on GitHub (open-lakehouse/lakehouse-masterclass)", href: REPO_URL },
            { label: "Apache-2.0 license", href: LICENSE_URL },
          ].map((l) => (
            <li key={l.href}>
              <a href={l.href} className="inline-flex items-center gap-1.5 text-primary hover:underline">
                {l.label} <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </li>
          ))}
        </ul>
      </article>
    </main>
    <SiteFooter />
  </div>
);

export default LakehouseMasterclass;
