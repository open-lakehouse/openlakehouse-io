// Glossary of core open lakehouse terms for /glossary. Plain data only so the page and
// generate-seo.ts share it. Definitions follow wording already used on this site
// (src/content/reference-architectures, src/content/agentic.ts); each term links to the
// on-site page that explains it. Leave a term out rather than guess at its definition.

export const SLUG = "/glossary";
export const TITLE = "Open Lakehouse glossary";
export const META_DESCRIPTION =
  "Plain-language definitions of core open lakehouse terms: table formats, snapshots, catalogs, medallion architecture, Spark Connect, Declarative Pipelines, agents and MCP, each linked to the page that explains it.";

export type GlossaryTerm = {
  term: string;
  definition: string;
  /** On-site page that explains the term. */
  seeHref: string;
  seeLabel: string;
};

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    term: "Agent sandbox",
    definition:
      "A container or microVM in which an agent's code runs. Provider credentials stay outside the sandbox, and the agent holds only its own identity.",
    seeHref: "/agentic-lakehouse",
    seeLabel: "The Agentic Lakehouse",
  },
  {
    term: "Agentic lakehouse",
    definition:
      "A lakehouse that AI agents work in: sandboxed sessions, tables read through a governed catalog, pipeline changes that go through review, and traces of every step.",
    seeHref: "/agentic-lakehouse",
    seeLabel: "The Agentic Lakehouse",
  },
  {
    term: "Backfill",
    definition:
      "Re-running a pipeline for past time intervals, for example after a fix or a late source load. The Airflow DAG in the batch medallion pattern replays past intervals for this.",
    seeHref: "/reference-architectures/batch-medallion",
    seeLabel: "Batch medallion with Spark Declarative Pipelines",
  },
  {
    term: "Catalog",
    definition:
      "A service that records which tables exist, where their metadata lives and who may use them. Engines ask the catalog for a table before they read or write it.",
    seeHref: "/technologies/catalogs",
    seeLabel: "Catalogs",
  },
  {
    term: "Change data capture (CDC)",
    definition:
      "Reading the inserts, updates and deletes made in a source system and applying them to a target table, in order, by key.",
    seeHref: "/reference-architectures/change-data-capture",
    seeLabel: "Change data capture with SCD type 2",
  },
  {
    term: "Checkpoint",
    definition:
      "A durable record of a streaming query's progress, so a restarted query resumes where it stopped. The checkpoint is what makes a streaming write to a table exactly-once.",
    seeHref: "/reference-architectures/streaming-medallion",
    seeLabel: "Streaming medallion",
  },
  {
    term: "Compaction",
    definition:
      "Rewriting many small data files as fewer, larger ones so that reads are faster. In Apache Iceberg this is done with the rewrite_data_files procedure.",
    seeHref: "/reference-architectures/streaming-medallion",
    seeLabel: "Streaming medallion",
  },
  {
    term: "Credential vending",
    definition:
      "The catalog returns short-lived storage credentials, scoped to one table's path, when an engine loads that table, so engines do not need broad storage keys.",
    seeHref: "/reference-architectures/multi-engine-catalog",
    seeLabel: "One catalog, many engines",
  },
  {
    term: "Delta Sharing",
    definition:
      "An open REST protocol for sharing live tables across organizations without copying them.",
    seeHref: "/reference-architectures/open-data-sharing",
    seeLabel: "Open data sharing",
  },
  {
    term: "Dry run",
    definition:
      "Running a pipeline's plan against the real catalog without processing data, to catch structural errors before any run changes a table.",
    seeHref: "/reference-architectures/governed-ai-agents",
    seeLabel: "Governed AI agents for data engineering",
  },
  {
    term: "Lakehouse",
    definition:
      "An architecture that keeps data in open table formats on object storage, so that many engines can query the same tables with warehouse-style transactions.",
    seeHref: "/open-source-data-engineering",
    seeLabel: "Open source data engineering",
  },
  {
    term: "Manifest",
    definition:
      "In Apache Iceberg, a file that lists data files together with their statistics. A manifest list points to the manifests that make up one snapshot.",
    seeHref: "/technologies/lakehouse-formats",
    seeLabel: "Lakehouse formats",
  },
  {
    term: "Medallion architecture",
    definition:
      "A layering convention: bronze holds raw data as it landed, silver holds cleaned and deduplicated data, and gold holds the aggregates that consumers read.",
    seeHref: "/reference-architectures/batch-medallion",
    seeLabel: "Batch medallion with Spark Declarative Pipelines",
  },
  {
    term: "Model Context Protocol (MCP)",
    definition:
      "An open protocol that exposes tools and data to AI agents, so one agent can use tools from many servers through the same interface.",
    seeHref: "/agentic-lakehouse",
    seeLabel: "The Agentic Lakehouse",
  },
  {
    term: "Object storage",
    definition:
      "Storage that holds data as objects behind an HTTP API, such as the S3 API. Lakehouse tables keep their data files in object storage.",
    seeHref: "/reference-architectures/laptop-open-lakehouse",
    seeLabel: "The open lakehouse on a laptop",
  },
  {
    term: "OpenLineage",
    definition:
      "An open standard for jobs to emit lineage events that record which tables each job read and wrote.",
    seeHref: "/technologies/open-governance",
    seeLabel: "Open governance",
  },
  {
    term: "Open table format",
    definition:
      "A table layout, such as Apache Iceberg or Delta Lake, that stores data as Parquet files together with metadata recording which files make up the table and how it has changed.",
    seeHref: "/technologies/lakehouse-formats",
    seeLabel: "Lakehouse formats",
  },
  {
    term: "Parquet",
    definition:
      "The columnar file format in which open table formats store their data by default.",
    seeHref: "/technologies/lakehouse-formats",
    seeLabel: "Lakehouse formats",
  },
  {
    term: "Policy pushdown",
    definition:
      "Enforcing access rules inside the query plan, so that filters and column masks run in the engine rather than in a view.",
    seeHref: "/reference-architectures/policy-and-lineage",
    seeLabel: "Policy pushdown and open lineage",
  },
  {
    term: "Real-Time Mode",
    definition:
      "A Structured Streaming trigger that processes records continuously, for queries that need millisecond latency.",
    seeHref: "/reference-architectures/real-time-streaming",
    seeLabel: "Real-time streaming with Spark Real-Time Mode",
  },
  {
    term: "REST catalog",
    definition:
      "The Apache Iceberg REST catalog specification: a standard HTTP API for listing, creating and committing Iceberg tables, so compatible engines can use any compliant catalog.",
    seeHref: "/technologies/catalogs",
    seeLabel: "Catalogs",
  },
  {
    term: "Semantic layer",
    definition:
      "Measures and dimensions defined once over a table and queried by name. In Spark, metric views declare them in YAML and query them with MEASURE().",
    seeHref: "/reference-architectures/semantic-layer",
    seeLabel: "Semantic layer with Spark metric views",
  },
  {
    term: "Snapshot",
    definition:
      "In Apache Iceberg, the state of a table after one commit, recorded as the set of data files that make up the table at that point. Snapshots let a table be read as it was and rolled back.",
    seeHref: "/agentic-lakehouse",
    seeLabel: "The Agentic Lakehouse",
  },
  {
    term: "Spark Connect",
    definition:
      "Spark's gRPC client-server protocol. Thin clients send query plans to a remote Spark server, so the client does not need to run a Spark driver.",
    seeHref: "/blog/apache-spark/idiots-guide-spark-connect-clients",
    seeLabel: "An Idiot's Guide to Spark Connect Clients",
  },
  {
    term: "Spark Declarative Pipelines",
    definition:
      "A framework in Apache Spark 4.1 and later in which you declare tables and flows, and Spark works out how to run them in dependency order.",
    seeHref: "/reference-architectures/batch-medallion",
    seeLabel: "Batch medallion with Spark Declarative Pipelines",
  },
  {
    term: "Structured Streaming",
    definition:
      "Spark's streaming engine, built on the DataFrame and SQL APIs. A query reads new data incrementally from a source and writes results to a sink.",
    seeHref: "/spark-masterclass",
    seeLabel: "Spark Masterclass",
  },
  {
    term: "Time travel",
    definition:
      "Querying a table as it was at an earlier version or snapshot. Delta Lake and Apache Iceberg both support it.",
    seeHref: "/technologies/delta-lake",
    seeLabel: "Delta Lake",
  },
  {
    term: "Variant",
    definition:
      "A Spark SQL data type that stores semi-structured data, such as JSON, in a binary encoding, so fields can be read without parsing the whole document.",
    seeHref: "/spark-masterclass",
    seeLabel: "Spark Masterclass",
  },
];

export const termId = (term: string) =>
  term
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
