import { lazy, Suspense, useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Seo } from "@/components/Seo";
import { PolicastFlow } from "@/components/PolicastFlow";
import { OpenLineageFlow } from "@/components/OpenLineageFlow";
// pdfjs needs browser APIs, so the reader loads only in the browser; the
// build-time prerender renders the download link without it.
const PdfReader = lazy(() => import("@/components/PdfReader").then((m) => ({ default: m.PdfReader })));
const ClientOnly = ({ children }: { children: React.ReactNode }) => {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? <Suspense fallback={null}>{children}</Suspense> : null;
};
import { Download } from "lucide-react";
import { TECHNOLOGY_CATEGORIES as data } from "@/content/technologies";

const TechnologyCategory = () => {
  const { slug } = useParams();
  const cat = slug ? data[slug] : null;

  if (!cat) {
    return (
      <div className="min-h-screen flex flex-col">
        <SiteHeader />
        <main className="container py-32 text-center">
          <h1 className="text-3xl font-bold">Category not found</h1>
          <Link to="/" className="mt-6 inline-block text-primary">Back home</Link>
        </main>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Seo
        title={`${cat.title} — Open Lakehouse Technologies`}
        description={cat.blurb}
        path={`/technologies/${slug}`}
      />
      <SiteHeader />
      <main className="flex-1">
        <section className="bg-brand-gradient text-primary-foreground">
          <div className="container py-20 md:py-28">
            <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-white/80 hover:text-white mb-6">
              <ArrowLeft className="h-4 w-4" /> Back
            </Link>
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-white">{cat.title}</h1>
            <p className="mt-5 text-lg md:text-xl text-white/85 max-w-2xl">{cat.blurb}</p>
          </div>
        </section>

        <section className="container py-20">
          <div className="grid sm:grid-cols-2 gap-6">
            {cat.items.map((it) => {
              const isAnchor = it.url.startsWith("#");
              const handleClick = isAnchor
                ? (e: React.MouseEvent) => {
                    e.preventDefault();
                    document
                      .querySelector(it.url)
                      ?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }
                : undefined;
              return (
                <a
                  key={it.name}
                  href={it.url}
                  onClick={handleClick}
                  target={isAnchor ? undefined : "_blank"}
                  rel={isAnchor ? undefined : "noopener noreferrer"}
                  className="group rounded-2xl border border-border bg-card p-6 shadow-card hover:shadow-glow hover:-translate-y-0.5 transition-all"
                >
                  <h3 className="text-xl font-semibold tracking-tight group-hover:text-primary transition-colors">{it.name}</h3>
                  <p className="mt-2 text-muted-foreground">{it.desc}</p>
                </a>
              );
            })}
          </div>
        </section>

        {slug === "lakehouse-formats" && (
          <section className="container pb-20">
            <div className="max-w-2xl mb-8">
              <p className="text-sm font-medium text-primary uppercase tracking-widest">Delta Lake</p>
              <h2 className="mt-3 text-2xl md:text-4xl font-bold tracking-tight">The Delta Lake Definitive Guide</h2>
              <p className="mt-3 text-muted-foreground">
                Read the full O'Reilly guide on modern data lakehouses with Delta Lake directly here, or download a copy for offline reading.
              </p>
              <div className="mt-5">
                <a
                  href="/resources/delta-lake-definitive-guide.pdf"
                  download="delta-lake-definitive-guide.pdf"
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium hover:bg-secondary transition-colors"
                >
                  <Download className="h-4 w-4" /> Download PDF
                </a>
              </div>
            </div>
            <ClientOnly>
              <PdfReader
                file="/resources/delta-lake-definitive-guide.pdf"
                downloadName="delta-lake-definitive-guide.pdf"
                title="The Delta Lake Definitive Guide"
              />
            </ClientOnly>
          </section>
        )}

        {slug === "compute-engines" && (
          <section className="container pb-16">
            <h2 className="text-2xl font-bold tracking-tight">Go deeper on Apache Spark</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                { to: "/spark-masterclass", label: "Spark Masterclass", text: "An open, runnable online book on Apache Spark 4.3." },
                { to: "/spark-matrix", label: "Spark Matrix", text: "Spark features across managed Spark platforms, traced to sources." },
              ].map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="block rounded-xl border border-border bg-card p-4 hover:border-primary">
                    <span className="font-semibold">{l.label}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">{l.text}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {slug === "agentic" && (
          <section className="container pb-16">
            <h2 className="text-2xl font-bold tracking-tight">Go deeper</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-3">
              {[
                { to: "/agentic-lakehouse", label: "The agentic lakehouse", text: "What it is, its layers and the guardrails that make it safe." },
                { to: "/agentic-data-engineering", label: "Agentic data engineering", text: "How AI agents write, test and run pipelines under policy." },
                { to: "/reference-architectures/governed-ai-agents", label: "Governed AI agents architecture", text: "The runnable reference architecture for agents on Spark." },
              ].map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="block rounded-xl border border-border bg-card p-4 hover:border-primary">
                    <span className="font-semibold">{l.label}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">{l.text}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {slug === "open-governance" && (
          <>
            <OpenLineageFlow />
            <PolicastFlow videoId="WMhaqR5pgYU" />
          </>
        )}

      </main>
      <SiteFooter />
    </div>
  );
};

export const TECH_SLUGS = Object.keys(data);

export default TechnologyCategory;
