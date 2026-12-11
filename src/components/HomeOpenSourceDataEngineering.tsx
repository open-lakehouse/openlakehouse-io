import { ArrowLink } from "@/components/site/ArrowLink";
import { SectionHeader } from "@/components/site/SectionHeader";

// Gives the homepage a passage that matches how people actually search
// ("open source data engineering") and links to the dedicated guide for
// deeper citation.
export const HomeOpenSourceDataEngineering = () => (
  <section
    id="open-source-data-engineering"
    aria-labelledby="open-source-data-engineering-heading"
    className="border-t border-border/40 bg-secondary/40"
  >
    <div className="container py-20 md:py-24">
      <SectionHeader
        eyebrow="Open source data engineering"
        title="Build a data platform you control."
        titleId="open-source-data-engineering-heading"
        description="Open source data engineering means storing data in open formats on storage you own, and reading it with any engine you choose. The stack spans Apache Spark and Apache Flink for compute, Delta Lake, Apache Iceberg, and Apache Hudi for storage, Unity Catalog and Apache Polaris for governance, and Apache Airflow for orchestration. No proprietary table format, no proprietary catalog, no lock-in."
      />
      <div className="mt-6 flex flex-col items-start gap-3">
        <ArrowLink to="/open-source-data-engineering">
          Read the open source data engineering guide
        </ArrowLink>
        <ArrowLink to="/reference-architectures">
          See the data engineering reference architectures
        </ArrowLink>
        <ArrowLink to="/agentic-data-engineering">
          Agentic data engineering: AI agents that build pipelines safely
        </ArrowLink>
      </div>
    </div>
  </section>
);
