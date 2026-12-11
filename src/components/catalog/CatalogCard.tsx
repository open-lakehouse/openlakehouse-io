import { Link } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import { formatPostDate } from "@/content/content";
import type { CatalogItem } from "@/lib/search-index";

/** Routes internal items through the router and opens external ones in a new tab. */
export const CatalogLink = ({
  item,
  className,
  children,
}: {
  item: Pick<CatalogItem, "url" | "external">;
  className?: string;
  children: React.ReactNode;
}) =>
  item.external ? (
    <a href={item.url} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  ) : (
    <Link to={item.url} className={className}>
      {children}
    </Link>
  );

/** Grid tile for any catalog item (post, episode, talk, guide, architecture or technology). */
export const CatalogCard = ({ item }: { item: CatalogItem }) => (
  <CatalogLink
    item={item}
    className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card text-inherit no-underline transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card"
  >
    {item.image && (
      <div className="aspect-[16/10] shrink-0 overflow-hidden bg-secondary">
        <img
          src={item.image}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>
    )}
    <div className="flex flex-1 flex-col gap-2.5 p-5 pb-6">
      <div className="font-mono text-xs uppercase tracking-[0.04em] text-primary">{item.type}</div>
      <h3 className="text-lg font-semibold leading-snug tracking-tight transition-colors group-hover:text-primary">
        {item.title}
        {item.external && <ExternalLink aria-hidden="true" className="ml-1.5 inline h-3.5 w-3.5 align-[-1px] text-muted-foreground" />}
      </h3>
      {item.description && <p className="line-clamp-2 text-[0.9375rem] leading-relaxed text-muted-foreground">{item.description}</p>}
      {item.date && (
        <time dateTime={item.date} className="mt-auto pt-2 text-[0.8125rem] text-muted-foreground">
          {formatPostDate(item.date)}
        </time>
      )}
    </div>
  </CatalogLink>
);
