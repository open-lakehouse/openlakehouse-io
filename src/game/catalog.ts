// Original catch catalog. Names and flavor text are written for this game and
// only loosely echo lakehouse concepts.

export type ItemKind = "securable" | "record";

export interface CatchItem {
  id: string;
  kind: ItemKind;
  name: string;
  flavor: string;
  points: number;
  weight: number;
}

export const ITEMS: readonly CatchItem[] = [
  {
    id: "table-trout-counts",
    kind: "securable",
    name: "Table: lake.cozy.trout_counts",
    flavor: "Every trout counted, none named. The lake keeps its own tally.",
    points: 10,
    weight: 3,
  },
  {
    id: "volume-bait-box",
    kind: "securable",
    name: "Volume: /Volumes/lake/cozy/bait_box",
    flavor: "A shoebox of raw files, kept in case the fish ever want them back.",
    points: 10,
    weight: 2,
  },
  {
    id: "model-lake-keeper",
    kind: "securable",
    name: "Model: lake-keeper-v2",
    flavor: "Trained on a summer of quiet shorelines. Predicts who comes back to the dock.",
    points: 15,
    weight: 1,
  },
  {
    id: "function-untangle-line",
    kind: "securable",
    name: "Function: untangle_line()",
    flavor: "Takes a knotted string and returns it straight.",
    points: 10,
    weight: 2,
  },
  {
    id: "dashboard-catch-report",
    kind: "securable",
    name: "Dashboard: Weekly Catch Report",
    flavor: "Charts of who fished what, refreshed every Monday at dawn.",
    points: 10,
    weight: 2,
  },
  {
    id: "record-pier-log",
    kind: "record",
    name: "Clean record: pier log, 03-14",
    flavor: "One row per cast, each with a timestamp that finally has a timezone.",
    points: 5,
    weight: 2,
  },
  {
    id: "record-lure-0042",
    kind: "record",
    name: "Clean record: lure_id 0042",
    flavor: "Two rows, same lure, now one. Tidy.",
    points: 5,
    weight: 2,
  },
  {
    id: "record-tide-level",
    kind: "record",
    name: "Clean record: tide_level 1.72",
    flavor: "A reading the water agreed with on the second try.",
    points: 5,
    weight: 1,
  },
];

// Dirty data is rolled separately so it can carry a puzzle instead of an item.
export const DIRTY_CHANCE = 0.18;
export const SECURABLE_CHANCE = 0.5;
export const DIRTY_POINTS = 15;
export const TOTAL_ITEMS = ITEMS.length;

export const itemById = (id: string): CatchItem | undefined => ITEMS.find((item) => item.id === id);
