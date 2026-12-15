import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Seo } from "@/components/Seo";
import { canonicalUrl, SITE_NAME, SITE_URL } from "@/lib/seo";
import { GLOSSARY_TERMS, META_DESCRIPTION, SLUG, TITLE, termId } from "@/content/glossary";

const letterOf = (term: string) => term[0].toUpperCase();

const letters = Array.from(new Set(GLOSSARY_TERMS.map((t) => letterOf(t.term)))).sort();
const grouped = letters.map((letter) => ({
  letter,
  terms: GLOSSARY_TERMS.filter((t) => letterOf(t.term) === letter).sort((a, b) => a.term.localeCompare(b.term)),
}));

// ---------- JSON-LD ----------

const definedTermSetLd = {
  "@context": "https://schema.org",
  "@type": "DefinedTermSet",
  "@id": canonicalUrl(SLUG),
  name: TITLE,
  description: META_DESCRIPTION,
  url: canonicalUrl(SLUG),
  inLanguage: "en",
  publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
  hasDefinedTerm: GLOSSARY_TERMS.map((t) => ({
    "@type": "DefinedTerm",
    "@id": `${canonicalUrl(SLUG)}#${termId(t.term)}`,
    name: t.term,
    description: t.definition,
    url: `${canonicalUrl(SLUG)}#${termId(t.term)}`,
    inDefinedTermSet: canonicalUrl(SLUG),
  })),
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

const Glossary = () => (
  <div className="min-h-screen flex flex-col">
    <Seo title={TITLE} description={META_DESCRIPTION} path={SLUG} jsonLd={[definedTermSetLd, breadcrumbLd]} />
    <SiteHeader />
    <main className="flex-1">
      <section className="relative overflow-hidden bg-brand-gradient">
        <div className="container py-20 md:py-28 max-w-4xl">
          <p className="text-sm font-medium uppercase tracking-widest text-white/80">Learn</p>
          <h1 className="mt-4 text-4xl md:text-6xl font-semibold tracking-tight text-white leading-[1.05]">{TITLE}</h1>
          <p className="mt-6 max-w-2xl text-lg text-white/85 leading-relaxed">{META_DESCRIPTION}</p>
        </div>
      </section>

      <div className="container pt-12">
        <nav aria-label="Glossary index" className="flex flex-wrap gap-2">
          {letters.map((letter) => (
            <a
              key={letter}
              href={`#letter-${letter.toLowerCase()}`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border text-sm font-semibold hover:border-primary hover:text-primary"
            >
              {letter}
            </a>
          ))}
        </nav>
      </div>

      <div className="container max-w-3xl py-12 md:py-16 space-y-14">
        {grouped.map((group) => (
          <section key={group.letter} aria-labelledby={`letter-${group.letter.toLowerCase()}`}>
            <h2
              id={`letter-${group.letter.toLowerCase()}`}
              className="scroll-mt-24 border-b border-border pb-2 text-2xl font-semibold tracking-tight text-primary"
            >
              {group.letter}
            </h2>
            <dl className="mt-2">
              {group.terms.map((t) => (
                <div key={t.term} className="scroll-mt-24 border-b border-border py-6">
                  <dt>
                    <h3 id={termId(t.term)} className="text-lg font-semibold tracking-tight">
                      {t.term}
                    </h3>
                  </dt>
                  <dd className="mt-2 space-y-3">
                    <p className="leading-relaxed text-muted-foreground">{t.definition}</p>
                    <Link
                      to={t.seeHref}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:gap-2.5 transition-all"
                    >
                      Read: {t.seeLabel} <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </main>
    <SiteFooter />
  </div>
);

export default Glossary;
