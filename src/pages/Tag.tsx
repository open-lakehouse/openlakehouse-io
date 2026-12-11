import { useParams } from "react-router-dom";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Seo } from "@/components/Seo";
import { CatalogCard } from "@/components/catalog/CatalogCard";
import NotFound from "@/pages/NotFound";
import { catalogTags, itemsForTag, tagPath } from "@/content/catalog";
import { CATALOG_TYPES } from "@/lib/search-index";

const TagPage = () => {
  const { tag = "" } = useParams();
  if (!catalogTags.includes(tag)) return <NotFound />;

  const items = itemsForTag(tag);
  const groups = CATALOG_TYPES.map((type) => ({ type, items: items.filter((i) => i.type === type) })).filter(
    (g) => g.items.length > 0,
  );
  const count = `${items.length} ${items.length === 1 ? "item" : "items"}`;

  return (
    <div className="min-h-screen flex flex-col">
      <Seo
        title={`Tagged “${tag}”`}
        description={`${count} tagged ${tag} on the Open Lakehouse: posts, podcast episodes and talks.`}
        path={tagPath(tag)}
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: `Tagged ${tag}`,
          about: tag,
          numberOfItems: items.length,
        }}
      />
      <SiteHeader />
      <main className="flex-1">
        <section className="container py-14 md:py-20">
          <header className="mb-12 flex max-w-2xl flex-col gap-4">
            <p className="font-mono text-xs uppercase tracking-[0.08em] text-muted-foreground">
              <span className="text-primary">Tag</span> <span aria-hidden="true">·</span> {count}
            </p>
            <h1 className="text-balance text-[clamp(2.25rem,5vw,3.5rem)] font-semibold leading-[1.05] tracking-[-0.035em]">
              #{tag}
            </h1>
          </header>

          {groups.map(({ type, items: group }) => (
            <section key={type} aria-labelledby={`tag-${type.replace(/\s+/g, "-").toLowerCase()}`} className="mb-14">
              <h2 id={`tag-${type.replace(/\s+/g, "-").toLowerCase()}`} className="mb-5 text-2xl font-semibold tracking-tight">
                {type}
              </h2>
              <div className="grid gap-5 md:grid-cols-3">
                {group.map((item) => (
                  <CatalogCard key={item.url} item={item} />
                ))}
              </div>
            </section>
          ))}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
};

export default TagPage;
