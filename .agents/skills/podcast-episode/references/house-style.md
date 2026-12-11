# TWIOL house style: episode title and description

Drawn from the first twelve episodes in the Riverside feed
(`https://api.riverside.com/hosting/aeXB70YD.rss`). Episodes 10–12 are the
current style; follow them over the older ones where they differ.

Where each piece appears:

| Piece | Riverside field | On openlakehouse.io |
| --- | --- | --- |
| Title | Episode title | `TWIOL #N: <title>` as the page `<h1>`, the podcast index, the homepage band, the `<title>` tag, and the JSON-LD `name`. The slug and URL come from it, permanently. |
| Description | Episode description (rich text) | "Show notes" on the episode page. Its first paragraph becomes `summary`: the JSON-LD description, the index search text, and the card blurb when there's no write-up. |

## Title

A list of the week's three to five biggest items, most important first.

- **Item shapes**: a project and version (`Polars 2.2`, `delta-rs 1.7`, `Unity
  Catalog 0.7`), a project and feature (`Spark Row Filters & Column Masks`,
  `Iceberg Materialized Views`), or a short verb phrase for the headline (`Iceberg
  V4 Drops ORC`, `GraphFrames joins Spark`). A non-release theme can close the
  list (`Edge Streaming & Micro Data Engineering`, `Agent SQL Queries`).
- **Separators**: commas. The last item may take `and` or `&`, or nothing (the
  latest two episodes use no conjunction). Use `&` inside an item
  (`Row Filters & Column Masks`).
- **Versions**: `major.minor`. Include the patch only when the patch is the news
  (`Hudi 1.1.2`).
- **Casing**: Title Case for ordinary words, but project names keep their
  canonical casing (`delta-rs`, `cuDF`, `DataFusion`, `DuckDB`, `NVIDIA`). Spec
  identifiers keep their spec form (`SERIALIZED_VALUE`, `OBJECT`,
  `FINITE_VECTOR`). See `project-names.md`.
- **Length**: 80–100 characters (the current episodes are 99). The slug keeps
  about the first 70 characters, so the first two or three items must identify
  the episode on their own.
- **Guests**: end with ` w/ <Full Name>`. **Specials**: start with
  `AI Special: ` (or the special's name).
- **Never**: the show name or episode number (the site adds `TWIOL #N: `),
  emoji, a trailing period, or hype ("Huge", "Insane", "You Won't Believe").

### Reference titles

```text
#12  Iceberg V4 Drops ORC, Polars 2.2 is Out, Spark OBJECT Type, Edge Streaming & Micro Data Engineering
#11  Spark Row Filters & Column Masks, Iceberg Materialized Views, delta-rs 1.7, Parquet Security Policy
#10  GraphFrames joins Spark, Iceberg View Spec Updates, Parquet SERIALIZED_VALUE, and Agent SQL Queries
#7   DuckDB 2.0, External Lookup Joins, Arrow Database Connectivity, and OpenCode 2.0
#6   Unity Catalog 0.7, Paimon 2.1, Hudi 1.1.2, Arrow 26.0, and new ASF top-level projects
     AI Special: Mistral's Le Chonk, Agent Standards, GLM-5.3 Evaluation, and More w/ Melanie Warrick
```

Don't copy episode 9's casing (`Datafusion Comet 1.2, Nvidia's cuDF`); it
should be `DataFusion Comet 1.2, NVIDIA's cuDF`.

## Description

One intro paragraph, then a bulleted list.

### Intro paragraph

- **Two or three sentences, 45–70 words.** Open with
  `Co-hosts Scott Haines and Lisa Cao …` (or `Lisa Cao and Scott Haines`). For a
  guest: `<Role> <Name> joins hosts Lisa Cao and Scott Haines to …`.
- Say what kind of week it was: the holiday or week number if the hosts mention
  it, and whether it was heavy on releases or proposals.
- Name **the thread running through it**: one theme that ties the news
  together (portability, hardening, specs replacing tribal knowledge). It's an
  observation about the week, not a list.
- The first sentence must stand alone, since the paragraph is reused as the
  summary.

### Bullets

- **Eight to ten bullets, in episode order**, one per segment; 20–45 words each,
  in one to three sentences.
- **First bullet: the cold open.** Say what the banter was about and how it got
  to data engineering ("GTA 6's 210 GB pre-download leads to a conversation
  about digital distribution, bandwidth costs, and why compression and
  multimodal data storage are turning into data engineering problems.").
- **A "Quick hits:" bullet** for the rapid-fire releases: `Quick hits: DuckDB
  2.0.1, DataFusion Ballista 56.0.0 in its release vote, and …`.
- **One bullet per major topic**: the project, the version or proposal ID
  (SPIP, FLIP-608, AIP-111, RFC-117), what it does, and its status (released,
  in an RC vote, vote passed, proposed, under discussion). Attribute opinions
  and explanations: "Lisa argues…", "Scott explains…", "the hosts dig into…".
- **Numbers the hosts cite** go in with their source framing: "reporting 1.9x
  faster merges and 58% lower peak memory on a 10,000-file table".
- **Last bullet: the close**, meaning the sign-off topic or what's coming next
  week ("The hosts close with what they're thankful for and preview the
  DataFusion and Arrow release votes landing next week.").
- Third person, present tense, plain words. No links (the write-up carries
  them), no "In this episode…" opener (the older style), no "exciting" or
  "game-changing", no exclamation marks.

### Reference description (episode 11)

```markdown
Co-hosts Lisa Cao and Scott Haines present their Thanksgiving-week episode that's lighter on releases and heavier on proposals, with Spark, Iceberg and Parquet doing most of the talking. The thread running through it is hardening: governance moving into the engine, specs pinning down how views and expressions behave across engines, and formats paying off old compatibility debts.

- GTA 6's 210 GB pre-download leads to a conversation about digital distribution, bandwidth costs, and why compression and multimodal data storage are turning into data engineering problems.
- Quick hits: delta-rs 1.7.0, DuckDB 2.0.1, Lakekeeper 0.15.1 with console 0.31.0, Omnigent 0.23, Kimi K2.5, and a Gluten release candidate. Lisa suggests the holiday quiet on the dev lists is partly people holding proposals until someone's around to respond.
- The vote to extend Spark's real-time mode to distributed batch SQL passed. Lisa imagines Spark picking its own execution mode (Project Feather, real-time, micro-batch or batch), and the hosts dig into misconfigured and agent-generated benchmarks and who should fund fair ones.
- A revised SPIP for pluggable row filter and column mask enforcement in Catalyst would give catalogs one supported API instead of session extensions. A related SPIP explores parallel reads through Spark Connect, making Connect the boundary between untrusted compute and enforcement.
- From the Spark dev list: two prototypes for routing Iceberg materialized views in Spark (catalog-based vs. an analyzer rule), and a new, not-yet-shepherded SPIP on row-order-independent non-deterministic expressions, targeting Spark 5.
- delta-rs 1.7.0 adds streamed merges with target-file pruning, reporting 1.9x faster merges and 58% lower peak memory on a 10,000-file table.
- Iceberg's materialized view and UDF work moves into the spec, alongside a v4 discussion on cross-engine determinism for functions in stored expressions. Scott argues Iceberg will stay a table format, as v4 moves to drop ORC, keep Avro, and debate room for Lance or Vortex.
- Parquet threads: fixing parquet-java's v2 page encryption in 1.19 even if older readers break, a first security policy that treats Parquet files as untrusted data, and removing the 8 KB page size recommendation.
- The hosts close with what they're thankful for and preview the DataFusion and Arrow release votes landing next week.
```

### Mistakes from earlier episodes not to repeat

| Written | Should be |
| --- | --- |
| LakeKeeper | Lakekeeper |
| OmniGent | Omnigent |
| Datafusion Comet, Data Fusion Comet | DataFusion Comet |
| Data Fusion Comet 1.10 (episode 5) | DataFusion Comet 1.1.0: the version was misheard too |
| Delta Rust 1.0 | delta-rs 1.0 |
| LLMD | llm-d |
| PipeCat | Pipecat |
| LeChonk in the notes, Le Chonk in the title | One spelling throughout, matching the fact-checked write-up (Le Chonk) |
| Nvidia | NVIDIA |
| Iceberg Data Fusion integration | iceberg-datafusion (the crate), or "Iceberg's DataFusion integration" |
