// Technology category pages (/technologies/:slug). Plain data so the page and
// the search and tag catalog share one list.

export type TechnologyCategoryData = {
  title: string;
  blurb: string;
  items: { name: string; desc: string; url: string }[];
};

export const TECHNOLOGY_CATEGORIES: Record<string, TechnologyCategoryData> = {
  "compute-engines": {
    title: "Compute Engines",
    blurb: "The execution layer of the open lakehouse — distributed query engines that read open formats from any storage.",
    items: [
      { name: "Apache Spark", desc: "The de-facto distributed analytics engine.", url: "https://spark.apache.org" },
      { name: "Apache Flink", desc: "Streaming-first stateful compute.", url: "https://flink.apache.org" },
      { name: "DataFusion", desc: "An embeddable, blazing-fast Rust query engine.", url: "https://datafusion.apache.org" },
    ],
  },
  "catalogs": {
    title: "Catalogs",
    blurb: "Open table catalogs that broker metadata, identity, and governance across engines.",
    items: [
      { name: "Unity Catalog", desc: "Open-source unified governance for data and AI.", url: "https://unitycatalog.io" },
      { name: "Apache Polaris", desc: "An open Iceberg REST catalog implementation.", url: "https://polaris.apache.org" },
      { name: "Lakekeeper", desc: "Lightweight Rust-based Iceberg REST catalog.", url: "https://docs.lakekeeper.io/" },
    ],
  },
  "agentic": {
    title: "Agentic",
    blurb: "The projects behind the agentic lakehouse: tools that let AI agents and ML workflows use the lakehouse safely.",
    items: [
      { name: "MLflow", desc: "Open lifecycle for ML and agentic systems.", url: "https://mlflow.org" },
      { name: "Omnigent", desc: "A common layer over Claude Code, Codex, Pi, and the agents you write yourself: swap or combine harnesses without rewriting, keep them in check with policies and sandboxing, and collaborate in real time on the same live session, from any device.", url: "https://omnigent.ai/" },
    ],
  },
  "lakehouse-formats": {
    title: "Lakehouse Formats",
    blurb: "Open table formats that bring ACID, time travel, and schema evolution to object storage.",
    items: [
      { name: "Apache Iceberg", desc: "A high-performance open table format.", url: "https://iceberg.apache.org" },
      { name: "Delta Lake", desc: "The first lakehouse storage format, now fully open.", url: "https://delta.io" },
      { name: "Apache Hudi", desc: "Streaming-first lakehouse format with upserts and incremental processing.", url: "https://hudi.apache.org" },
    ],
  },
  "orchestration": {
    title: "Orchestration",
    blurb: "Workflow engines that schedule, coordinate, and observe data and AI pipelines across the lakehouse.",
    items: [
      { name: "Apache Airflow", desc: "The most widely adopted open-source workflow orchestrator.", url: "https://airflow.apache.org" },
      { name: "Temporal", desc: "Durable execution platform for reliable, long-running workflows.", url: "https://temporal.io" },
    ],
  },
  "open-governance": {
    title: "Open Governance",
    blurb: "Vendor-neutral standards for lineage, policy, and access control across the stack.",
    items: [
      { name: "OpenLineage", desc: "Open standard for data lineage collection.", url: "#open-lineage" },
      { name: "Policies", desc: "Declarative, portable data policies.", url: "#open-policies" },
      { name: "ABAC", desc: "Attribute-based access control for fine-grained governance.", url: "#" },
    ],
  },
};
