// Ordered reading paths shown on /learn. Each step links to a page that already exists
// on the site; keep targets in sync with the routes in src/AppRoutes.tsx.

export type LearningStep = { title: string; to: string; note: string };
export type LearningPath = { id: string; title: string; audience: string; steps: LearningStep[] };

export const LEARNING_PATHS: LearningPath[] = [
  {
    id: "new-to-the-lakehouse",
    title: "New to the lakehouse",
    audience: "You know SQL or Python and want the mental model before you build anything.",
    steps: [
      {
        title: "Getting started with Delta Lake",
        to: "/learn/getting-started/delta-lake",
        note: "ACID tables on object storage in five minutes.",
      },
      {
        title: "Getting started with Unity Catalog",
        to: "/learn/getting-started/unity-catalog",
        note: "The open catalog for tables and AI assets.",
      },
      {
        title: "Lakehouse Masterclass",
        to: "/lakehouse-masterclass",
        note: "Build the whole stack on one machine, one layer per chapter.",
      },
      {
        title: "Reference architectures",
        to: "/reference-architectures",
        note: "See how the same parts fit together in production-shaped systems.",
      },
    ],
  },
  {
    id: "spark-engineer",
    title: "Spark engineer",
    audience: "You run Spark jobs and want to know what happens below the DataFrame API.",
    steps: [
      {
        title: "Getting started with Apache Spark",
        to: "/learn/getting-started/apache-spark",
        note: "The interactive shell and self-contained applications.",
      },
      {
        title: "Spark Masterclass",
        to: "/spark-masterclass",
        note: "An open online book on Spark 4.3, with the code and output behind every result.",
      },
      {
        title: "Spark Matrix",
        to: "/spark-matrix",
        note: "Which Spark features each managed platform supports, and where that is sourced from.",
      },
    ],
  },
  {
    id: "agentic-data-engineering",
    title: "Agentic data engineering",
    audience: "You want AI agents to build pipelines without giving them unchecked write access.",
    steps: [
      {
        title: "The Agentic Lakehouse",
        to: "/agentic-lakehouse",
        note: "The whole picture: sandboxed agents, a catalog they can read and tracing.",
      },
      {
        title: "Agentic Data Engineering",
        to: "/agentic-data-engineering",
        note: "How agents write, test and run pipelines under platform policies.",
      },
      {
        title: "Governed AI agents for data engineering",
        to: "/reference-architectures/governed-ai-agents",
        note: "The production shape: pull-request-only output, CI dry runs and identity-pinned access.",
      },
    ],
  },
];
