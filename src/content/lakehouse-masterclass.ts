// Single source of truth for the /lakehouse-masterclass page and the home-page card.
// The course is "Build Your First Open Lakehouse" in open-lakehouse/lakehouse-masterclass
// (Apache-2.0). Plain data only (no JSX) so the React page and generate-seo.ts can both
// import it. CHAPTERS mirrors textbook/chapters and the mkdocs nav in that repo; refresh
// it from there when the course adds or renames chapters. The banner is vendored from
// that repo; refresh both when the course changes.

export const SLUG = "/lakehouse-masterclass";
export const TITLE = "Lakehouse Masterclass";
export const SUBTITLE = "Build Your First Open Lakehouse";
export const TAGLINE = "Build a complete open lakehouse on one machine, starting from an empty directory.";

export const COURSE_URL = "https://open-lakehouse.github.io/lakehouse-masterclass/";
export const REPO_URL = "https://github.com/open-lakehouse/lakehouse-masterclass";
export const LICENSE_URL = "https://www.apache.org/licenses/LICENSE-2.0";
export const BANNER_SRC = "/assets/masterclasses/lakehouse-masterclass.jpg";

export const META_DESCRIPTION =
  "Lakehouse Masterclass is a free, open-source course that builds a complete open lakehouse on one machine: object storage, Apache Spark, Apache Iceberg, Unity Catalog OSS, streaming, orchestration, serving, ML and a policy-constrained agent, in 15 chapters.";

// Self-contained definition block, front-loaded so answer engines can lift it whole.
export const DEFINITION =
  "Lakehouse Masterclass, also published as Build Your First Open Lakehouse, is a free, Apache-2.0-licensed online course. It starts from an empty directory and adds one architectural layer per chapter until the system runs on a single machine with no cloud account: SeaweedFS object storage, Apache Spark through Spark Connect, Apache Iceberg tables in Unity Catalog OSS, Kafka and Structured Streaming, Spark Declarative Pipelines, Apache Airflow, DuckDB serving, MLflow, and an agent under explicit policies. Each chapter ends with a checkpoint that verifies the layer works.";

// One-sentence blurb for the home-page card and listing cards.
export const CARD_DESCRIPTION =
  "Start from an empty directory and build a complete open lakehouse on one machine: object storage, Spark, Iceberg, an open catalog, batch and streaming pipelines, orchestration, serving, ML, and a policy-constrained agent.";

export const DESCRIPTION =
  "A practical course that turns the open lakehouse architecture diagram into a running system. Each chapter adds one layer, uses the layer before it, and ends with a checkpoint. The finish line is one order stream ingested twice without duplicates, transformed into tested Silver and Gold tables, resumed from a streaming checkpoint, backfilled through Airflow, queried from a second engine, tied to the snapshot that trained a model, and operated through explicit agent policies.";

export type Chapter = { number: string; title: string; slug: string };

// Titles and order match the chapter headings in textbook/chapters/.
export const CHAPTERS: Chapter[] = [
  { number: "1", title: "Foundations", slug: "ch01-foundations" },
  { number: "2", title: "Setup", slug: "ch02-setup" },
  { number: "3", title: "Agentic data engineering", slug: "ch03-agentic-data-engineering" },
  { number: "4", title: "Storage", slug: "ch04-storage" },
  { number: "5", title: "Compute", slug: "ch05-compute" },
  { number: "5.5", title: "Iceberg for Spark 4.3", slug: "ch05-5-iceberg-runtime" },
  { number: "6", title: "Tables and Catalog", slug: "ch06-tables-catalog" },
  { number: "7", title: "Ingestion", slug: "ch07-ingestion" },
  { number: "8", title: "Transformation", slug: "ch08-transformation" },
  { number: "9", title: "Streaming", slug: "ch09-streaming" },
  { number: "10", title: "Orchestration", slug: "ch10-orchestration" },
  { number: "11", title: "Serving", slug: "ch11-serving" },
  { number: "12", title: "AI", slug: "ch12-ai" },
  { number: "13", title: "Agents", slug: "ch13-agents" },
  { number: "14", title: "Deploy, Teardown, and Where to Go Next", slug: "ch14-deploy-teardown" },
];

export const chapterUrl = (c: Chapter) => `${COURSE_URL}chapters/${c.slug}/`;
export const CHAPTER_COUNT = CHAPTERS.length;

export const REQUIREMENTS = [
  "About 16 GB of memory. An 8 GB machine works with the Spark worker capped and later services stopped; Chapter 5 sets the resource limits.",
  "Docker with Compose v2.",
  "Python 3.12.",
  "Git and a POSIX-compatible shell.",
];

export const AUDIENCE =
  "Working knowledge of Python, SQL and a command-line shell is enough. Prior Spark, Kafka, Docker or distributed-systems experience is not required, and no cloud account is needed.";

export const STACK = [
  "SeaweedFS",
  "Apache Spark",
  "Spark Connect",
  "Apache Iceberg",
  "Unity Catalog OSS",
  "Apache Kafka",
  "Spark Declarative Pipelines",
  "Apache Airflow",
  "DuckDB",
  "MLflow",
  "Omnigent",
  "Ollama",
];
