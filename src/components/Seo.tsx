import { Helmet } from "react-helmet-async";
import { absoluteUrl, canonicalUrl, SITE_NAME, SOCIAL_CARD_SIZE, socialCardFor } from "@/lib/seo";

type SeoProps = {
  title: string;
  description: string;
  path: string; // route path beginning with "/"
  /** Override the local canonical for content republished from another site. */
  canonical?: string;
  type?: "website" | "article" | "profile";
  /** Social image. Defaults to the generated card for the path (socialCardFor). */
  image?: string;
  /** Any number of JSON-LD objects to attach to this page. */
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
  /** When true, append " — Open Lakehouse" to <title>. Default true. */
  suffix?: boolean;
  /** Emit <meta name="robots" content="noindex,nofollow"> — use for preview content. */
  noindex?: boolean;
};

/**
 * Per-route <head> for SEO + GEO (LLM citations).
 *
 * Renders title, description, canonical, open graph, twitter card, and any
 * number of JSON-LD blocks. Pairs with the static sitewide head in
 * index.html — Helmet overrides per-route values for JS-executing crawlers.
 */
export const Seo = ({
  title,
  description,
  path,
  canonical,
  type = "website",
  image,
  jsonLd,
  suffix = true,
  noindex = false,
}: SeoProps) => {
  const url = canonical ?? canonicalUrl(path);
  // Only the generated cards have known dimensions; a page's own image may be any size.
  const generated = !image;
  const imageUrl = absoluteUrl(image ?? socialCardFor(path));
  const fullTitle = suffix && !title.includes(SITE_NAME) ? `${title} — ${SITE_NAME}` : title;
  const ldArr = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      {noindex && <meta name="robots" content="noindex,nofollow" />}
      <link rel="canonical" href={url} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:type" content={type} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:image" content={imageUrl} />
      {generated && <meta property="og:image:width" content={String(SOCIAL_CARD_SIZE.width)} />}
      {generated && <meta property="og:image:height" content={String(SOCIAL_CARD_SIZE.height)} />}
      <meta property="og:image:alt" content={title} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={imageUrl} />
      {ldArr.map((obj, i) => (
        <script key={i} type="application/ld+json">
          {JSON.stringify(obj)}
        </script>
      ))}
    </Helmet>
  );
};
