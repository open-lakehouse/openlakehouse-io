// Talks have no per-talk tags, so a channel's topic stands in as its tag. That
// puts talks on the same tag pages as the posts about that topic. Pure data so
// scripts/generate-seo.ts can use the same rule for the sitemap.
const CHANNEL_TAGS: Record<string, string> = {
  "Apache Iceberg": "apache-iceberg",
  "Apache Spark": "spark",
  "Delta Lake": "delta-lake",
  MLflow: "mlflow",
};

export const talkTags = (channel: string, frontmatterTags: string[] = []) =>
  [...new Set([...(CHANNEL_TAGS[channel] ? [CHANNEL_TAGS[channel]] : []), ...frontmatterTags])];
