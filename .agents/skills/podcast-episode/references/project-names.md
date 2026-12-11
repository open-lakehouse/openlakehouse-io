# Canonical names for TWIOL transcripts, titles, and show notes

Use these spellings in the transcript (via `transcript-corrections.json`), the
title, the description, and the write-up. The "Misheard as" column lists forms
seen in real transcripts; most of them already have a correction rule. The
corrections file is the mechanical source of truth; this page is for judgment.
When a name isn't here, check the project's own README or site and add it.

In prose, "Apache" is optional after the first mention (`Apache Iceberg`, then
`Iceberg`). Repo and crate names are lowercase with hyphens and stay that way
even at the start of a sentence.

## Table formats and catalogs

| Name | Notes | Misheard as |
| --- | --- | --- |
| Apache Iceberg | Spec versions are `v3`, `v4` (lowercase in prose; `V4` is fine in a title). Library releases are `1.12`, `1.13`. | iceberg |
| Iceberg REST catalog (IRC) | | rest catalog, IRS C |
| iceberg-rust, iceberg-datafusion | Repo and crate names | Iceberg Data Fusion |
| Delta Lake | | delta lake |
| delta-rs | The Rust implementation; never "Delta Rust" or "Delta RS" in writing | delta rust, delta rs |
| Apache Hudi, hudi-rs | | hootie, hoodie, foodie, Hooty RS |
| Apache Paimon, PyPaimon | | pymon, pypymon |
| Lance, LanceDB | Lance is the format; LanceDB is the database | Lance DB |
| Vortex, DuckLake, UniForm | | |
| Unity Catalog | Both words capitalized | Unity catalog |
| Apache Polaris | | |
| Lakekeeper | One word, lowercase k | LakeKeeper, lake keeper, lakey bird |
| OpenFGA, Open Policy Agent (OPA) | Authorization back ends | open policy agent |

## File formats, memory formats, and connectivity

| Name | Notes | Misheard as |
| --- | --- | --- |
| Apache Parquet | Logical types are uppercase: `VARIANT`, `FILE`, `FINITE_VECTOR`, `SERIALIZED_VALUE` | parquet |
| parquet-java | The Java implementation, formerly parquet-mr | parquet Java |
| Hardwood | Gunnar Morling's Parquet reader and writer for Java | hardwood |
| Apache Arrow, arrow-rs, PyArrow | | aero, Pyarrow |
| ADBC (Arrow Database Connectivity) | | Aero Database Connectivity |
| Arrow Flight SQL | | Aero Flight SQL |
| Apache Avro, Apache ORC, Protobuf, Thrift, gRPC | | proto buff, preta buff, GRPC |
| ALP, FastLanes | Encodings | |
| pgvector | | PG vector |

## Engines and accelerators

| Name | Notes | Misheard as |
| --- | --- | --- |
| Apache Spark, PySpark | Spark SQL types are uppercase: `VARIANT`, `OBJECT`, `UUID` | spark |
| Spark Connect, Spark Declarative Pipelines (SDP), Catalyst | | |
| SPIP | Spark Project Improvement Proposal; plural SPIPs | S pip, S-Pips, CESPIP |
| GraphFrames | | |
| Apache DataFusion | Versions are major-first: `56.0.0` | data fusion, Datafusion |
| DataFusion Comet | The Spark accelerator built on DataFusion; versions `1.x` | DataFusion comment, Datafusion Comet |
| DataFusion Ballista | | |
| datafusion-distributed, datafusion-contrib | Repo names | DataFusion contrib |
| DataFusion Spark, DataFusion Java | Spark-compatible functions for DataFusion; DataFusion's Java bindings | DataFusion spark, DataFusion java |
| Apache Gluten, Velox | Gluten is the Spark plugin; Velox is its native back end | gluten |
| cuDF | NVIDIA's GPU DataFrame library; the Spark plugin was formerly the RAPIDS Accelerator | QDF, CUDF, C UDF |
| DuckDB, DuckDB-Wasm | | duckdb, duck db |
| Polars | | polars |
| Apache Flink, FLIP | Flink Improvement Proposal | flink |
| Apache Kafka, KIP | Kafka Improvement Proposal | |
| Trino | | tree number |
| Apache Auron | Rust-native accelerator; became a top-level project in 2026 | |

## Orchestration, storage, and infrastructure

| Name | Notes | Misheard as |
| --- | --- | --- |
| Apache Airflow, AIP | Airflow Improvement Proposal | airflow |
| MinIO, Ceph, RustFS, SeaweedFS | S3-compatible object stores | Minio, Cweed FS, CWDFS |
| Apache OpenDAL, Apache Reqsign | | |
| Kubernetes, Helm, Minikube | | |
| CI/CD, GitHub Actions | | CICD, CI C D |

## AI and agents

| Name | Notes | Misheard as |
| --- | --- | --- |
| MLflow | | ml flow, MLFlow |
| Omnigent | | omnigen, OmniGent |
| Claude, Claude Code, Claude Design | Products, not open source; spell them right anyway | Cloud Code, Cloud, Club |
| OpenCode, Cursor, Codex | | open code |
| vLLM, SGLang, llm-d | | LLMD |
| LangChain, LangSmith, PyTorch | | |
| MCP (Model Context Protocol) | | |
| Pipecat | Daily's voice-agent framework | PipeCat |
| OpenAI | Only when it's the company or its API spec. "Open AI" spoken about open models is not OpenAI. | open AI |

## Companies

Columnar (the company Scott credits with much of the ADBC work; misheard as
Colymer), Databricks, NVIDIA
(misheard as Nvidia), Riverside (the podcast platform), Twilio.

## People

Hosts: **Lisa Cao** (the show credits her as Lisa N. Cao) and **Scott Haines**
(misheard as Scott Haynes).

| Name | Context | Misheard as |
| --- | --- | --- |
| Andrew Lamb | DataFusion | |
| Andy Grove | DataFusion, Ballista, Comet | |
| Anoop Johnson | Iceberg v4 adaptive metadata tree | |
| Dongjoon Hyun | Spark | dongjun |
| Gunnar Morling | Hardwood | Gunner |
| Holden Karau | Spark PMC; shepherds many SPIPs | |
| Huaxin Gao | Spark | huashin |
| Hyukjin Kwon | Spark | hugh chin |
| Jungtaek Lim | Spark Structured Streaming | gintake |
| Melanie Warrick | Guest, AI special | |
| Neelesh Salian | Parquet | nillish |
| Ramin Gharib | Flink committer | raman garib |
| Russell Spitzer | Iceberg PMC, Parquet committer | |
| Serge Rielau | Spark SQL (OBJECT type SPIP) | |
| Szehon Ho | Iceberg | tsi hanho |

An unfamiliar name in a transcript is more likely misheard than new. Check the
dev list thread or the GitHub PR the hosts were reading before you write it
down. If you can't check it, leave it as spoken and list it for the user.
