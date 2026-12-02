// The Spark Matrix table, adapted from MatrixView.tsx in
// open-lakehouse/spark-matrix. It renders fully on the server (prerender) so
// every feature row and cell is in the static HTML; filters, the runtime
// pickers and the cell details only work once the client mounts.
//
// Cells carry data-p (platform column) / data-a (Apache column) and data-f
// (feature row) and are handled by one click listener on the table, which
// keeps the prerendered markup small.
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { ChevronDown, Menu, Search, X } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  APACHE_MINORS,
  CATEGORIES,
  LEVEL_META,
  MARKERS,
  MARKER_META,
  SHOWN_PLATFORMS,
  STATUSES,
  STATUS_META,
  apacheLevel,
  byCurrency,
  cellFor,
  defaultRuntime,
  features,
  hasIt,
  humanize,
  markersOf,
  shortName,
  shortUrl,
  statusOf,
  vendorCell,
  vendorRows,
  type CellInfo,
  type Claim,
  type Column,
  type Feature,
  type Level,
  type Marker,
  type Platform,
  type Runtime,
} from "@/lib/spark-matrix";

/** useLayoutEffect on the client, useEffect during SSR, so measuring the hover
 *  card before paint does not warn when the matrix is prerendered. */
const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

const VENDOR_ROWS = vendorRows(SHOWN_PLATFORMS);

/** How many tracked features sit in each category, for the Capabilities filter
 *  counts in the rail. Static: the data does not change at runtime. */
const CATEGORY_COUNTS: Record<string, number> = (() => {
  const m: Record<string, number> = {};
  for (const f of features) m[f.category] = (m[f.category] ?? 0) + 1;
  return m;
})();
const TOTAL_FEATURES = features.length;

/** Link styling shared by the cell detail, the feature detail and the reused
 *  Apache-evidence sub-render. */
const LINK = "break-all text-primary underline underline-offset-2 hover:no-underline";

/** Platforms offered in the picker, grouped by vendor. Both the vendor groups
 *  and the platforms within each are ordered by version currency, most current
 *  first, so the panel follows the same order as the matrix columns. Apache is
 *  not in this set; it stays pinned first. */
const PLATFORMS_BY_VENDOR: { vendor: string; items: Platform[] }[] = (() => {
  const groups: { vendor: string; items: Platform[] }[] = [];
  for (const p of SHOWN_PLATFORMS) {
    const g = groups.find((x) => x.vendor === p.vendor);
    if (g) g.items.push(p);
    else groups.push({ vendor: p.vendor, items: [p] });
  }
  for (const g of groups) g.items.sort(byCurrency);
  // SHOWN_PLATFORMS is already most-current first, so the first time a vendor
  // appears is its most-current platform: that fixes the group order too.
  return groups;
})();

interface Selection {
  title: string;
  feature?: Feature;
  platform?: Platform;
  runtime?: Runtime;
  apacheMinor?: string;
  level: Level;
  claims: Claim[];
  via?: string;
  /** A feature-name click opens a feature-only detail (no platform, no Apache
   *  column): the richest surface for a single feature. */
  featureOnly?: boolean;
}

interface Tip {
  x: number;
  y: number;
  /** When true the preferred placement is above the anchor row (not enough room
   *  below); the card's bottom edge sits at y. The final position is then clamped
   *  into the viewport once the card's height is measured. */
  above?: boolean;
  heading: string;
  level?: Level;
  /** The matrix column the cell is in, so the hover card shows the same markers
   *  the cell does. Absent for feature-name tips. */
  column?: Column;
  text?: string;
  quote?: string;
  links: { label: string; href: string }[];
}

const clip = (t: string, n = 220) => (t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t);

/** The first sentence of a summary, used for the feature detail's default-behaviour
 *  note so the stated default is shown in full, not truncated. */
const firstSentence = (s: string) => {
  const m = s.match(/^.*?[.!?](\s|$)/);
  return (m ? m[0] : s).trim();
};

const runtimeLabel = (r?: Runtime) => (r ? r.label.replace(/\s*\(.*\)$/, "") : "No runtime");

/** A short runtime identifier for chips and column headers: product and version
 *  without the parenthetical detail, trailing comma clauses or dates (e.g.
 *  "Databricks Runtime 19", "Serverless compute"). The full label stays in the
 *  panel dropdown and the cell detail sheet. */
const runtimeShort = (r?: Runtime) =>
  r
    ? r.label
        .replace(/\s*\(.*\)\s*$/, "")
        .replace(/\s+release of .*$/i, "")
        .split(",")[0]
        .trim()
    : "No runtime";

const verKey = (v: string | null) => (v ?? "0").split(".").map((n) => n.padStart(3, "0")).join(".");
/** Newest Apache release first, so a runtime's missing features sit at the top of each category. */
const bySinceDesc = (a: Feature, b: Feature) => verKey(b.since).localeCompare(verKey(a.since));
const LATEST_MINOR = APACHE_MINORS[0];
/** Spark features in the newest Apache release line that this runtime does not have. */
const missingFromLatest = (p: Platform, runtimeId: string | undefined) =>
  features.filter(
    (f) => !f.vendor_only && apacheLevel(f, LATEST_MINOR) === "documented" && !hasIt(cellFor(p, runtimeId, f).level),
  ).length;

function matches(text: string, q: string) {
  return !q || text.toLowerCase().includes(q.toLowerCase());
}

/** A small inline chip for a marker, used in the legend, the hover card and the
 *  detail sheet. Markers are never a colour; they read as neutral badges. */
function MarkerChip({ marker }: { marker: Marker }) {
  const m = MARKER_META[marker];
  return (
    <span className="smx-mark" aria-hidden="true">
      {m.cell ? <span className="smx-mark-glyph">{m.cell}</span> : null}
      {m.label}
    </span>
  );
}

export function Legend() {
  const provenance = MARKERS.filter((m) => m.kind === "provenance");
  const caveats = MARKERS.filter((m) => m.kind === "caveat");
  return (
    <div className="space-y-2 text-xs">
      {/* The four statuses are the colour key: one per cell. */}
      <ul className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Status (cell colour)">
        {STATUSES.map((s) => (
          <li key={s.status} className="flex items-center gap-1.5">
            <span className={`smx-c smx-${s.status} !h-5 !w-7 !min-w-0`} aria-hidden="true">
              {s.short}
            </span>
            <span className="font-medium">{s.label}</span>
          </li>
        ))}
      </ul>
      {/* Markers are independent of colour: provenance and caveats shown as badges. */}
      <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 text-muted-foreground" aria-label="Markers">
        <li className="font-medium text-foreground">Markers:</li>
        {provenance.map((m) => (
          <li key={m.marker}>
            <MarkerChip marker={m.marker} />
          </li>
        ))}
        <li aria-hidden="true" className="text-border">
          |
        </li>
        {caveats.map((m) => (
          <li key={m.marker}>
            <MarkerChip marker={m.marker} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Features of the newest Apache line that an older Apache line does not have. */
const apacheMissing = (m: string) =>
  features.filter((f) => !f.vendor_only && apacheLevel(f, LATEST_MINOR) === "documented" && apacheLevel(f, m) !== "documented")
    .length;

/** Above the table: how far each service, and each older Apache line, is behind the newest Apache release. */
export function GapSummary() {
  const total = features.filter((f) => !f.vendor_only && apacheLevel(f, LATEST_MINOR) === "documented").length;
  // One combined list: the older Apache release lines and each managed service at
  // its newest generally available runtime, sorted by how many features they are
  // missing from the newest Apache line, longest gap first.
  const gapItems: { key: string; label: JSX.Element; title?: string; n: number; sortName: string }[] = [
    ...APACHE_MINORS.slice(1).map((m) => ({
      key: `apache-${m}`,
      label: (
        <span className="truncate">
          <span className="text-muted-foreground">Apache </span>
          <span className="font-mono text-xs">Spark {m}</span>
        </span>
      ),
      title: `Apache Spark ${m}`,
      n: apacheMissing(m),
      sortName: `Spark ${m}`,
    })),
    ...SHOWN_PLATFORMS.map((p) => ({ p, r: defaultRuntime(p) }))
      .filter((x) => x.r?.spark_base)
      .map(({ p, r }) => ({
        key: p.id,
        label: (
          <span className="truncate">
            <span className="text-muted-foreground">{p.vendor} </span>
            {shortName(p)}
            <span className="ml-1 font-mono text-xs text-muted-foreground">Spark {r?.spark_base}</span>
          </span>
        ),
        title: `${p.name}, ${runtimeLabel(r)}`,
        n: missingFromLatest(p, r?.id),
        sortName: shortName(p),
      })),
  ].sort((a, b) => b.n - a.n || a.sortName.localeCompare(b.sortName));
  const bar = (n: number) => `${Math.round((n / Math.max(total, 1)) * 100)}%`;
  return (
    <section aria-labelledby="smx-gap-heading" className="mt-10 rounded-xl border border-border bg-card p-4 md:p-6">
      <h3 id="smx-gap-heading" className="text-lg font-bold tracking-tight md:text-xl">
        How far behind Apache Spark {LATEST_MINOR} is your platform?
      </h3>
      <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
        Spark {APACHE_MINORS.slice(1, 4).join(", ")} are not interchangeable: each minor release adds features the
        older lines do not have. Of the {total} Spark features tracked in Apache Spark {LATEST_MINOR}, this is what each
        line and each service at its newest generally available runtime is missing, longest bar first.
      </p>

      {/* One combined list, Apache release lines and managed services together,
          sorted by the size of the gap, longest first. */}
      <ul className="mt-5 space-y-1.5 text-sm">
        {gapItems.map((it) => (
          <li key={it.key} className="grid grid-cols-[minmax(0,14rem)_minmax(0,1fr)_5.5rem] items-center gap-3">
            <span className="truncate" title={it.title}>
              {it.label}
            </span>
            <span className="h-2 rounded bg-muted"><span className="smx-gapbar" style={{ width: bar(it.n) }} /></span>
            <span
              className={`text-right text-xs font-semibold ${it.n ? "text-red-700 dark:text-red-300" : "text-green-700 dark:text-green-300"}`}
            >
              {it.n ? `missing ${it.n}` : "all of " + LATEST_MINOR}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function MatrixTable() {
  // The matrix opens with the Apache Spark columns only; readers add the
  // managed platforms they want to compare. `selected` holds which platform ids
  // are shown; the columns themselves are sorted alphabetically (see `cols`).
  const [selected, setSelected] = useState<string[]>([]);
  // Platform selection lives in a collapsible side panel, not a modal, so the
  // reader keeps the matrix in view while adding or removing columns. It opens
  // expanded because adding platforms to compare is the core value of the page;
  // the reader can collapse it from the panel or the toolbar toggle.
  const [panelOpen, setPanelOpen] = useState(true);
  // When the panel is opened from a column's Change runtime link, focus that
  // platform's runtime control once the panel is open.
  const [focusPlatform, setFocusPlatform] = useState<string | null>(null);
  const openPanel = (platformId: string | null = null) => {
    setFocusPlatform(platformId);
    setPanelOpen(true);
  };
  useEffect(() => {
    if (!panelOpen || !focusPlatform) return;
    // The panel is open by default, so a column's "Change runtime" link just
    // scrolls that platform's dropdown into view and focuses it, rather than
    // opening a separate flow. focus-within highlights the control.
    const el = document.getElementById(`smx-rt-${focusPlatform}`);
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
    el?.focus();
    setFocusPlatform(null);
  }, [panelOpen, focusPlatform]);
  // The Capabilities filter is multi-select: the reader ticks any number of
  // categories and the matrix shows features in ANY of them (OR). An empty set
  // means no filter, so every capability shows.
  const [cats, setCats] = useState<string[]>([]);
  const toggleCat = (id: string) => setCats((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  // The Capabilities filter and the vendor groups are collapsible accordions in
  // the rail. Capabilities opens expanded so the category counts prerender; a
  // vendor group is expanded unless its entry here is explicitly false.
  const [capsOpen, setCapsOpen] = useState(true);
  const [collapsedVendors, setCollapsedVendors] = useState<Record<string, boolean>>({});
  const vendorOpen = (v: string) => !collapsedVendors[v];
  const toggleVendor = (v: string) => setCollapsedVendors((s) => ({ ...s, [v]: !s[v] }));
  const [q, setQ] = useState("");
  const [onlyDiff, setOnlyDiff] = useState(false);
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [sel, setSel] = useState<Selection | null>(null);
  const [tip, setTip] = useState<Tip | null>(null);
  // The card's final viewport position, set after its height is measured so it is
  // always clamped fully on-screen. Null until measured, so the first paint of a
  // new card is hidden rather than flashing at an unclamped spot.
  const [tipPos, setTipPos] = useState<{ top: number; left: number; maxHeight: number } | null>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const tipTimer = useRef<number | undefined>(undefined);
  const keepTip = () => window.clearTimeout(tipTimer.current);
  const dropTip = () => {
    keepTip();
    tipTimer.current = window.setTimeout(() => setTip(null), 180);
  };
  // The hover card is positioned in viewport coordinates, so any scroll closes it.
  useEffect(() => {
    const close = () => setTip(null);
    window.addEventListener("scroll", close, { passive: true, capture: true });
    return () => window.removeEventListener("scroll", close, { capture: true });
  }, []);
  // Measure the card and clamp it into the viewport. `above` is only a preferred
  // placement: the card is pinned so its top never goes above the margin, then its
  // height is capped so its bottom never goes below the margin either (it scrolls
  // internally if the content, including the taller marker row, does not fit).
  // Runs before paint, so the clamped position is the first shown.
  useIsomorphicLayoutEffect(() => {
    if (!tip) {
      setTipPos(null);
      return;
    }
    const el = tipRef.current;
    if (!el) return;
    const margin = 8;
    // scrollHeight is the natural content height, unaffected by any maxHeight left
    // over from the previous card, so re-measuring never feeds back on itself.
    const height = el.scrollHeight;
    const width = el.offsetWidth;
    // The card is position:fixed, but an ancestor may shift its containing block
    // off the viewport origin. Measure that offset (rendered rect vs the `top`/
    // `left` currently applied) and compensate, so the values we set land the card
    // at true viewport coordinates.
    const cs = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    const offsetY = rect.top - (parseFloat(cs.top) || 0);
    const offsetX = rect.left - (parseFloat(cs.left) || 0);
    const avail = window.innerHeight - margin * 2;
    const h = Math.min(height, avail);
    const preferredTop = tip.above ? tip.y - h : tip.y;
    const topV = Math.min(Math.max(margin, preferredTop), Math.max(margin, window.innerHeight - margin - h));
    const leftV = Math.min(Math.max(margin, tip.x), Math.max(margin, window.innerWidth - margin - width));
    // Cap the height to whatever is left below the viewport top, so the card is
    // always fully on-screen regardless of content height or a late reflow.
    const maxHeight = window.innerHeight - margin - topV;
    setTipPos({ top: topV - offsetY, left: leftV - offsetX, maxHeight });
  }, [tip]);

  const runtimeOf = (p: Platform) => p.runtimes.find((r) => r.id === picked[p.id]) ?? defaultRuntime(p);
  const cols = selected
    .map((id) => SHOWN_PLATFORMS.find((p) => p.id === id))
    .filter((p): p is Platform => Boolean(p))
    // Columns appear by version currency, most current first, matching the panel,
    // regardless of the order the reader added them.
    .sort(byCurrency);
  const colRuntimes = cols.map(runtimeOf);
  const nCols = 1 + APACHE_MINORS.length + cols.length;

  const rows = useMemo(() => {
    const list = features.filter(
      (f) => (cats.length === 0 || cats.includes(f.category)) && (matches(f.title, q) || matches(f.summary, q)),
    );
    return [...list].sort(bySinceDesc).map((f) => ({ f, cells: cols.map((p, i) => cellFor(p, colRuntimes[i]?.id, f)) }));
    // colRuntimes is derived from cols and picked.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cats, q, selected, picked]);

  // "Only rows where services differ" needs at least two service columns.
  const canDiff = cols.length >= 2;
  const visible =
    onlyDiff && canDiff
      ? rows.filter(({ cells }) => {
          const got = cells.map((c) => hasIt(c.level));
          return got.some(Boolean) && got.some((x) => !x);
        })
      : rows;
  const vendor = cats.length === 0 || cats.includes("platform") ? VENDOR_ROWS.filter((v) => matches(v.title, q)) : [];
  const sparkVisible = visible.filter((r) => !r.f.vendor_only);

  const addPlatform = (id: string) => setSelected((s) => (s.includes(id) ? s : [...s, id]));
  const removePlatform = (id: string) => setSelected((s) => s.filter((x) => x !== id));
  const setRuntime = (pid: string, rid: string) => setPicked((prev) => ({ ...prev, [pid]: rid }));

  const onTableClick = (e: MouseEvent<HTMLTableElement>) => {
    // A click on a feature name opens the feature-only detail, the richest
    // single-feature surface, independent of any column.
    const featBtn = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-feat-open]");
    if (featBtn) {
      const f = features.find((x) => x.id === featBtn.dataset.featOpen);
      if (f) setSel({ title: f.title, feature: f, featureOnly: true, level: apacheLevel(f, LATEST_MINOR), claims: [] });
      return;
    }
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-f]");
    if (!btn) return;
    const fid = btn.dataset.f!;
    const a = btn.dataset.a;
    const pi = btn.dataset.p;
    if (a) {
      const f = features.find((x) => x.id === fid)!;
      setSel({ title: f.title, feature: f, apacheMinor: a, level: apacheLevel(f, a), claims: [] });
      return;
    }
    const p = cols[Number(pi)];
    const r = colRuntimes[Number(pi)];
    if (!p) return;
    if (fid.startsWith("other:")) {
      const v = VENDOR_ROWS.find((x) => x.id === fid)!;
      const c = vendorCell(p, r?.id, fid);
      setSel({ title: v.title, platform: p, runtime: r, level: c.level, claims: c.claims, via: c.via });
      return;
    }
    const f = features.find((x) => x.id === fid)!;
    const c = cellFor(p, r?.id, f);
    setSel({ title: f.title, feature: f, platform: p, runtime: r, level: c.level, claims: c.claims, via: c.via });
  };

  const onTableOver = (e: MouseEvent<HTMLTableElement>) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>("button[data-f], th[data-feat]");
    if (!el) return dropTip();
    keepTip();
    const box = el.getBoundingClientRect();
    // Flip the card above the row when there is not enough room below it, so a
    // near-bottom feature's card stays fully on-screen.
    const above = window.innerHeight - box.bottom < 300;
    const at = { x: Math.min(box.left, window.innerWidth - 336), y: above ? box.top - 6 : box.bottom + 6, above };
    if (el.dataset.feat) {
      const f = features.find((x) => x.id === el.dataset.feat);
      if (!f) return;
      const links = f.docs ? [{ label: "Spark documentation", href: f.docs }] : [];
      const ev = f.evidence.find((x) => x.url);
      if (ev?.url) links.push({ label: "Apache source", href: ev.url });
      setTip({ ...at, heading: f.title, text: f.summary + (f.since ? ` In Apache Spark since ${f.since}.` : ""), links });
      return;
    }
    const fid = el.dataset.f!;
    const a = el.dataset.a;
    const f = features.find((x) => x.id === fid);
    if (a && f) {
      const level = apacheLevel(f, a);
      const ev = f.evidence.find((x) => x.url);
      setTip({
        ...at,
        heading: `${f.title} in Apache Spark ${a}`,
        level,
        column: "apache",
        text: level === "absent" ? `Added in Apache Spark ${f.since}.` : `In Apache Spark since ${f.since}.`,
        links: ev?.url ? [{ label: "Apache source", href: ev.url }] : [],
      });
      return;
    }
    const p = cols[Number(el.dataset.p)];
    const r = colRuntimes[Number(el.dataset.p)];
    if (!p) return;
    const c = fid.startsWith("other:") ? vendorCell(p, r?.id, fid) : f ? cellFor(p, r?.id, f) : null;
    if (!c) return;
    const claim = c.claims.find((x) => x.source) ?? c.claims[0];
    const links: Tip["links"] = [];
    if (claim?.source) links.push({ label: `Vendor source: ${shortUrl(claim.source).split("/")[0]}`, href: claim.source });
    let text: string | undefined;
    if (c.level === "inherited" && f) {
      text = `${shortName(p)} documents nothing either way. Its runtime is Apache Spark ${r?.spark_base}, which has this feature (since ${f.since}).`;
      const ev = f.evidence.find((x) => x.url);
      if (ev?.url) links.push({ label: "Apache source", href: ev.url });
    } else if (c.level === "absent" && f) {
      text = `Added in Apache Spark ${f.since}. ${shortName(p)} runs Apache Spark ${r?.spark_base} and documents no backport.`;
    } else if (c.via) {
      text = `From ${c.via}, which this runtime pairs with.`;
    }
    if (r?.source) links.push({ label: "Runtime version source", href: r.source });
    setTip({
      ...at,
      heading: `${f?.title ?? humanize(fid)} on ${shortName(p)}`,
      level: c.level,
      column: "vendor",
      text: claim?.note ?? text,
      quote: claim?.quote ? clip(claim.quote) : undefined,
      links,
    });
  };

  const cellButton = (level: Level, column: Column, data: Record<string, string>, since?: string | null) => {
    const status = statusOf(level);
    const s = STATUS_META[status];
    // The in-OSS provenance marker is dropped from the cell glyph (and its
    // screen-reader text); it stays in the cell detail and the legend.
    const marks = markersOf(level, column).filter((m) => m !== "in-oss");
    const absentSince = level === "absent" && since ? ` Added in Apache Spark ${since}.` : "";
    return (
      <button type="button" className={`smx-c smx-${status}`} {...data}>
        <span aria-hidden="true" className="inline-flex items-center justify-center gap-0.5">
          <span>{s.short}</span>
          {marks.map((m) => (
            <span key={m} className="smx-cellmark">
              {MARKER_META[m].cell}
            </span>
          ))}
        </span>
        <span className="sr-only">
          {s.label}
          {marks.length ? `. ${marks.map((m) => MARKER_META[m].label).join(", ")}` : ""}
          {absentSince}
        </span>
      </button>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/40 p-2.5">
        <button
          type="button"
          onClick={() => setPanelOpen((o) => !o)}
          aria-expanded={panelOpen}
          aria-controls="smx-platform-panel"
          aria-label={panelOpen ? "Hide the filter rail" : "Show the filter rail"}
          title={panelOpen ? "Hide filters" : "Show filters"}
          className="inline-flex items-center gap-1.5 rounded-md bg-primary px-2.5 py-1.5 text-primary-foreground hover:bg-primary/90"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
          {cols.length > 0 ? <span className="text-xs font-semibold">{cols.length}</span> : null}
        </button>
        <label className="relative">
          <span className="sr-only">Search features</span>
          <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search features"
            className="h-8 w-44 rounded-md border border-input bg-background pl-7 pr-2 text-xs sm:w-56"
          />
        </label>
        <label className={`flex items-center gap-1.5 text-xs ${canDiff ? "" : "opacity-50"}`}>
          <input
            type="checkbox"
            checked={onlyDiff && canDiff}
            disabled={!canDiff}
            onChange={(e) => setOnlyDiff(e.target.checked)}
            className="accent-[hsl(var(--primary))]"
          />
          Only rows where services differ
        </label>
      </div>

      {/* When nothing is selected, orient the reader. Active selections show in the
          left rail (and each column header), so a separate chips row is redundant. */}
      {cols.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Showing Apache Spark releases only. Use{" "}
          <span className="font-medium text-foreground">Add platforms to compare</span> to add a managed Spark service
          and choose its runtime.
        </p>
      ) : null}
      <Legend />

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        {panelOpen ? (
          <aside
            id="smx-platform-panel"
            aria-label="Add platforms to compare"
            // Pinned like a Sephora filter rail: on wide screens it sticks below
            // the site header (h-16) and the matrix's own sticky column headers
            // (top-[65px]), staying in view as the matrix scrolls, and scrolls
            // internally if the platform list is taller than the viewport.
            className="w-full shrink-0 rounded-xl border border-border bg-card p-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:w-80 lg:overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-semibold text-foreground">Filter the matrix</h3>
              <button
                type="button"
                onClick={() => setPanelOpen(false)}
                aria-label="Hide the filter rail"
                className="-mr-1 -mt-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Capabilities filter: tick any number of categories, each with its
                feature count, to narrow the matrix. None ticked shows them all. */}
            <div className="mt-4 border-t border-border pt-4">
              <button
                type="button"
                onClick={() => setCapsOpen((o) => !o)}
                aria-expanded={capsOpen}
                className="flex w-full items-center justify-between text-sm font-semibold text-foreground"
              >
                Capabilities
                <ChevronDown className={`h-4 w-4 transition-transform ${capsOpen ? "" : "-rotate-90"}`} aria-hidden="true" />
              </button>
              {capsOpen ? (
                <>
                  <div className="mt-1 flex items-center justify-between text-[0.7rem] text-muted-foreground">
                    <span>{cats.length ? `${cats.length} selected` : `All ${TOTAL_FEATURES}`}</span>
                    {cats.length ? (
                      <button type="button" onClick={() => setCats([])} className="font-medium text-primary hover:underline">
                        Clear
                      </button>
                    ) : null}
                  </div>
                  <ul className="mt-1.5 space-y-1.5">
                    {CATEGORIES.map((c) => {
                      const on = cats.includes(c.id);
                      return (
                        <li key={c.id}>
                          <label className="flex items-center gap-2 text-xs">
                            <input
                              type="checkbox"
                              checked={on}
                              onChange={() => toggleCat(c.id)}
                              className="accent-[hsl(var(--primary))]"
                            />
                            <span className="flex-1 truncate text-foreground">{c.title}</span>
                            <span className="shrink-0 tabular-nums text-muted-foreground">({CATEGORY_COUNTS[c.id] ?? 0})</span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </>
              ) : null}
            </div>

            <div className="mt-4 border-t border-border pt-4">
              <h4 className="text-sm font-semibold text-foreground">Add platforms to compare</h4>
              <p className="mt-1 text-xs text-muted-foreground">
                Pick the managed Spark services to show next to Apache Spark, and each one's runtime. Uncheck here, or
                use a column's remove control, to drop one.
              </p>
            </div>
            <div className="mt-4 space-y-4">
              {PLATFORMS_BY_VENDOR.map((group) => {
                const open = vendorOpen(group.vendor);
                return (
                <div key={group.vendor}>
                  <button
                    type="button"
                    onClick={() => toggleVendor(group.vendor)}
                    aria-expanded={open}
                    className="mb-1.5 flex w-full items-center justify-between text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground"
                  >
                    {group.vendor}
                    <ChevronDown className={`h-3 w-3 transition-transform ${open ? "" : "-rotate-90"}`} aria-hidden="true" />
                  </button>
                  {open ? (
                  <ul className="space-y-2.5">
                    {group.items.map((p) => {
                      const on = selected.includes(p.id);
                      const r = runtimeOf(p);
                      return (
                        <li key={p.id} className="flex flex-col gap-1">
                          <label className="flex items-center gap-2 text-sm">
                            <input
                              type="checkbox"
                              checked={on}
                              onChange={() => (on ? removePlatform(p.id) : addPlatform(p.id))}
                              className="accent-[hsl(var(--primary))]"
                            />
                            <span className="font-semibold text-foreground">{p.name}</span>
                          </label>
                          {p.runtimes.length > 1 ? (
                            // Native select kept for behavior and accessibility, but made
                            // transparent and overlaid on a wrapping label so the full
                            // selected runtime shows without the closed control clipping it.
                            <div className="relative ml-6 rounded border border-input bg-background focus-within:ring-1 focus-within:ring-ring">
                              <span className="block whitespace-normal py-1 pl-1.5 pr-6 text-[0.7rem] font-normal leading-snug text-muted-foreground">
                                {runtimeLabel(r)}
                                {r?.status === "eol" ? " (EOL)" : ""}
                              </span>
                              <ChevronDown className="pointer-events-none absolute right-1.5 top-1.5 h-3 w-3 text-muted-foreground" />
                              <select
                                id={`smx-rt-${p.id}`}
                                className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0"
                                value={r?.id}
                                onChange={(e) => setRuntime(p.id, e.target.value)}
                                aria-label={`${p.name} runtime`}
                              >
                                {p.runtimes.map((rt) => (
                                  <option key={rt.id} value={rt.id}>
                                    {runtimeLabel(rt)}
                                    {rt.status === "eol" ? " (EOL)" : ""}
                                  </option>
                                ))}
                              </select>
                            </div>
                          ) : (
                            <span className="ml-6 whitespace-normal text-[0.7rem] font-normal leading-snug text-muted-foreground">
                              {runtimeLabel(r)}
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                  ) : null}
                </div>
                );
              })}
            </div>
          </aside>
        ) : null}
        <div className="smx-scroll w-max max-w-none">
          <table className="smx" onClick={onTableClick} onMouseOver={onTableOver} onMouseLeave={dropTip}>
          <caption className="sr-only">
            Apache Spark features (rows) across managed Spark services (columns), each at its newest generally available
            runtime, with Apache Spark releases for comparison. Each cell gives the support level; select it for the
            source.
          </caption>
          <thead>
            <tr>
              <th scope="col" className="smx-feat smx-corner">
                <span className="text-xs font-semibold">Feature</span>{" "}
                <span className="text-xs text-muted-foreground">({visible.length + vendor.length})</span>
              </th>
              {APACHE_MINORS.map((m) => (
                <th key={m} scope="col" className="smx-acol">
                  <span className="block text-[0.65rem] font-semibold uppercase tracking-wide text-accent">Apache</span>
                  <span className="block font-mono text-xs">{m}</span>
                  {apacheMissing(m) > 0 ? <span className="smx-behind">Missing {apacheMissing(m)}</span> : null}
                </th>
              ))}
              {cols.map((p, i) => {
                const r = colRuntimes[i];
                return (
                  <th key={p.id} scope="col" className="smx-pcol text-left">
                    <div className="flex items-start justify-between gap-1">
                      <span className="block text-[0.6rem] uppercase tracking-wide text-muted-foreground">{p.vendor}</span>
                      <button
                        type="button"
                        onClick={() => removePlatform(p.id)}
                        aria-label={`Remove ${p.name}`}
                        className="-mr-0.5 -mt-0.5 inline-flex h-4 w-4 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="block text-xs font-semibold leading-tight text-foreground" title={p.name}>
                      {shortName(p)}
                    </span>
                    <span className="mt-1 block text-[0.65rem] leading-tight text-muted-foreground" title={runtimeLabel(r)}>
                      {runtimeShort(r)}
                    </span>
                    <span className="mt-0.5 block font-mono text-[0.65rem] text-muted-foreground">
                      Spark {r?.spark_base ?? "?"}
                      {r?.spark_via ? "*" : ""}
                    </span>
                    {p.runtimes.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => openPanel(p.id)}
                        className="mt-0.5 block text-[0.6rem] font-normal text-primary hover:underline"
                      >
                        Change runtime
                      </button>
                    ) : null}
                    {(() => {
                      const n = missingFromLatest(p, r?.id);
                      return n > 0 ? (
                        <span className="smx-behind">
                          Missing {n} from {LATEST_MINOR}
                        </span>
                      ) : null;
                    })()}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {CATEGORIES.map((c) => {
              const inCat = visible.filter((r) => r.f.category === c.id);
              const extra = c.id === "platform" ? vendor : [];
              if (!inCat.length && !extra.length) return null;
              return (
                <Fragment key={c.id}>
                  <tr className="smx-cat">
                    <th colSpan={nCols} scope="colgroup" id={`smx-${c.id}`}>
                      <div>
                        {c.title}
                        <span>{c.blurb}</span>
                      </div>
                    </th>
                  </tr>
                  {inCat.map(({ f, cells }) => (
                    <tr key={f.id}>
                      <th scope="row" className="smx-feat" data-feat={f.id}>
                        <button type="button" data-feat-open={f.id} className="smx-feat-name">
                          {f.title}
                        </button>
                        {f.vendor_only ? <small>Vendor capability</small> : null}
                        {f.summary ? <span className="smx-feat-desc">{f.summary}</span> : null}
                      </th>
                      {APACHE_MINORS.map((m) => (
                        <td key={m}>{f.vendor_only ? null : cellButton(apacheLevel(f, m), "apache", { "data-f": f.id, "data-a": m }, f.since)}</td>
                      ))}
                      {cells.map((cell: CellInfo, i) => (
                        <td key={cols[i].id} className="smx-pcol">
                          {cellButton(cell.level, "vendor", { "data-f": f.id, "data-p": String(i) }, f.since)}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {extra.map((v) => (
                    <tr key={v.id}>
                      <th scope="row" className="smx-feat">
                        <b>{v.title}</b>
                        <small>{v.vendors.join(", ")} only</small>
                      </th>
                      {APACHE_MINORS.map((m) => (
                        <td key={m} />
                      ))}
                      {cols.map((p, i) => {
                        const cell = vendorCell(p, colRuntimes[i]?.id, v.id);
                        return (
                          <td key={p.id} className="smx-pcol">
                            {cell.level === "undocumented" ? null : cellButton(cell.level, "vendor", { "data-f": v.id, "data-p": String(i) })}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </Fragment>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="smx-feat">
                Spark features available
                <small>of {sparkVisible.length} shown</small>
              </th>
              {APACHE_MINORS.map((m) => (
                <td key={m}>{sparkVisible.filter(({ f }) => apacheLevel(f, m) === "documented").length}</td>
              ))}
              {cols.map((p, i) => (
                <td key={p.id} className="smx-pcol">
                  {sparkVisible.filter(({ cells }) => hasIt(cells[i].level)).length}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        The Apache Spark release columns are sorted newest first. Added services follow by how current their newest
        supported Spark version is, most current first, each shown at its newest generally available runtime; change the
        runtime from the panel or the column's Change runtime link. A <span className="font-mono">*</span> marks a Spark
        version the vendor states through a paired product. Select a cell for its source.
      </p>

      {tip && (
        <div
          ref={tipRef}
          role="tooltip"
          className="fixed z-50 w-80 overflow-y-auto rounded-lg border border-border bg-popover p-3 text-xs text-popover-foreground shadow-lg"
          style={{
            left: tipPos?.left ?? Math.max(8, tip.x),
            top: tipPos?.top ?? tip.y,
            maxHeight: tipPos?.maxHeight,
            visibility: tipPos ? "visible" : "hidden",
          }}
          onMouseEnter={keepTip}
          onMouseLeave={dropTip}
        >
          <p className="font-semibold">{tip.heading}</p>
          {tip.level && (
            <div className="mt-1 space-y-1">
              <p className="flex items-center gap-1.5">
                <span className={`smx-c smx-${statusOf(tip.level)} !h-4 !w-6 !min-w-0`} aria-hidden="true">
                  {STATUS_META[statusOf(tip.level)].short}
                </span>
                {STATUS_META[statusOf(tip.level)].label}
              </p>
              {markersOf(tip.level, tip.column ?? "vendor").filter((m) => m !== "in-oss").length > 0 && (
                <p className="flex flex-wrap items-center gap-1">
                  {markersOf(tip.level, tip.column ?? "vendor")
                    .filter((m) => m !== "in-oss")
                    .map((m) => (
                      <MarkerChip key={m} marker={m} />
                    ))}
                </p>
              )}
            </div>
          )}
          {tip.text && <p className="mt-1 text-muted-foreground">{tip.text}</p>}
          {tip.quote && <blockquote className="mt-1.5 border-l-2 border-primary pl-2 italic">"{tip.quote}"</blockquote>}
          {tip.links.length > 0 && (
            <ul className="mt-2 space-y-0.5">
              {tip.links.map((l) => (
                <li key={l.href + l.label}>
                  <a className="text-primary underline-offset-2 hover:underline" href={l.href} target="_blank" rel="noreferrer">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-[0.65rem] text-muted-foreground">Click the cell for the full evidence.</p>
        </div>
      )}

      <Sheet open={!!sel} onOpenChange={(o) => !o && setSel(null)}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
          {sel && <CellDetails sel={sel} />}
        </SheetContent>
      </Sheet>
    </div>
  );
}

/** The Apache-provenance sub-render: the feature's Apache availability, its
 *  evidence patterns and the docs link. Reused by the per-cell detail and the
 *  feature-only detail. `showVersions` appends the full release list to the
 *  "since" line; `hideSummary` drops the summary when the caller already shows
 *  it. The per-cell detail calls it with the defaults, so its output is
 *  unchanged. */
function ApacheEvidence({ f, showVersions = false, hideSummary = false }: { f: Feature; showVersions?: boolean; hideSummary?: boolean }) {
  if (f.vendor_only) return null;
  return (
    <div>
      <p className="font-medium">
        In Apache Spark since {f.since ?? "never"}
        {showVersions && f.in.length ? `; in ${f.in.join(", ")}` : ""}
      </p>
      {!hideSummary && <p className="mt-1 text-muted-foreground">{f.summary}</p>}
      <ul className="mt-2 space-y-1">
        {f.evidence.map((e, i) => (
          <li key={i} className="flex flex-wrap items-baseline gap-x-2">
            <span className="rounded-full border border-border px-2 text-xs">{e.kind}</span>
            <code className="break-all font-mono text-xs">{e.pattern}</code>
            <span className="text-xs text-muted-foreground">since {e.since ?? "n/a"}</span>
            {e.url && (
              <a className={LINK} href={e.url} target="_blank" rel="noreferrer">
                source
              </a>
            )}
          </li>
        ))}
      </ul>
      {f.docs && (
        <a className={`${LINK} mt-2 inline-block`} href={f.docs} target="_blank" rel="noreferrer">
          Spark documentation
        </a>
      )}
    </div>
  );
}

/** The feature-only detail: the richest single-feature surface, independent of
 *  any column. Opened by clicking a feature name. */
function FeatureDetails({ f }: { f: Feature }) {
  const cat = CATEGORIES.find((c) => c.id === f.category);
  const configEvidence = f.evidence.filter((e) => e.kind === "config");
  // The *-default features document an on/off-by-default behaviour; its stating
  // sentence is the first sentence of the summary, surfaced in full here so the
  // default is not buried in the prose.
  const defaultSentence = f.id.endsWith("-default") ? firstSentence(f.summary) : null;
  return (
    <div className="space-y-4 text-sm">
      <SheetHeader>
        {cat && <p className="text-xs uppercase tracking-wide text-muted-foreground">{cat.title}</p>}
        <SheetTitle>{f.title}</SheetTitle>
        {cat && <SheetDescription>{cat.blurb}</SheetDescription>}
      </SheetHeader>

      <p>{f.summary}</p>

      {defaultSentence && (
        <div className="rounded-md border-l-4 border-primary bg-muted/50 p-3">
          <p className="font-medium">Default behaviour</p>
          <p className="mt-1">{defaultSentence}</p>
        </div>
      )}

      {configEvidence.length > 0 && (
        <div>
          <p className="font-medium">Config</p>
          <ul className="mt-2 space-y-1">
            {configEvidence.map((e, i) => (
              <li key={i} className="flex flex-wrap items-baseline gap-x-2">
                <code className="break-all font-mono text-xs">{e.pattern}</code>
                <span className="text-xs text-muted-foreground">since {e.since ?? "n/a"}</span>
                {e.url && (
                  <a className={LINK} href={e.url} target="_blank" rel="noreferrer">
                    source
                  </a>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <ApacheEvidence f={f} showVersions hideSummary />
    </div>
  );
}

function CellDetails({ sel }: { sel: Selection }) {
  const { feature: f, platform: p, runtime: r, level, claims } = sel;
  if (sel.featureOnly && f) return <FeatureDetails f={f} />;
  const status = statusOf(level);
  const s = STATUS_META[status];
  const marks = markersOf(level, p ? "vendor" : "apache");
  const lm = LEVEL_META[level];
  const where = p ? `${p.name}, ${runtimeLabel(r)}` : `Apache Spark ${sel.apacheMinor}`;
  const link = LINK;
  // The shared level meanings are written for a vendor runtime. An Apache column
  // cell (no platform) needs source-verified wording instead of the vendor
  // phrasing, branched on the actual level so it never asserts Apache support for
  // a feature with no Apache evidence (e.g. a vendor-only row at level "unknown").
  const meaning = !p
    ? hasIt(level)
      ? `Apache Spark ${sel.apacheMinor} includes this feature, verified in Spark's source at that release.`
      : level === "absent"
        ? `Apache Spark ${sel.apacheMinor} does not include this feature; that release line predates it.`
        : `Apache Spark ${sel.apacheMinor} does not include this feature.`
    : lm.meaning;
  return (
    <div className="space-y-4 text-sm">
      <SheetHeader>
        <p className="text-xs uppercase tracking-wide text-muted-foreground">{where}</p>
        <SheetTitle>{sel.title}</SheetTitle>
        <SheetDescription className="flex flex-col gap-2 sm:items-start">
          <span className="flex flex-wrap items-center gap-2">
            <span className={`smx-c smx-${status} !w-auto px-2`}>{s.label}</span>
            {marks.map((mk) => (
              <MarkerChip key={mk} marker={mk} />
            ))}
          </span>
          <span>{meaning}</span>
        </SheetDescription>
      </SheetHeader>

      {r && (
        <dl className="grid grid-cols-[7.5rem_1fr] gap-y-1">
          <dt className="text-muted-foreground">Spark</dt>
          <dd className="font-mono text-xs">
            {r.spark ?? "not stated"}
            {r.spark_base && r.spark !== r.spark_base ? ` (Apache ${r.spark_base})` : ""}
          </dd>
          {r.spark_via && (
            <>
              <dt className="text-muted-foreground">Via</dt>
              <dd>
                {r.spark_via.label}
                {r.spark_via.quote && <span className="block italic text-muted-foreground">"{r.spark_via.quote}"</span>}
                {r.spark_via.source && (
                  <a className={link} href={r.spark_via.source} target="_blank" rel="noreferrer">
                    {shortUrl(r.spark_via.source)}
                  </a>
                )}
              </dd>
            </>
          )}
          {r.status && (
            <>
              <dt className="text-muted-foreground">Status</dt>
              <dd>{r.status}</dd>
            </>
          )}
          {r.source && (
            <>
              <dt className="text-muted-foreground">Version source</dt>
              <dd>
                <a className={link} href={r.source} target="_blank" rel="noreferrer">
                  {shortUrl(r.source)}
                </a>
              </dd>
            </>
          )}
        </dl>
      )}

      {sel.via && claims.length > 0 && (
        <p>
          Inherited from <b>{sel.via}</b>, which this runtime pairs with. A claim documented for this product itself would
          override it.
        </p>
      )}
      {claims.map((claim, i) => (
        <div
          key={i}
          className={`rounded-md border-l-4 bg-muted/50 p-3 ${i === 0 ? "border-primary" : "border-border"}`}
        >
          <p className="font-medium">
            Vendor documentation ({claim.status})
            {claims.length > 1 && i === 0 ? ", the most specific claim, sets the cell" : ""}
          </p>
          {claim.note && <p className="mt-1">{claim.note}</p>}
          {claim.quote && <blockquote className="mt-2 italic text-muted-foreground">"{claim.quote}"</blockquote>}
          {claim.source && (
            <a className={`${link} mt-2 inline-block`} href={claim.source} target="_blank" rel="noreferrer">
              {shortUrl(claim.source)}
            </a>
          )}
        </div>
      ))}

      {f && <ApacheEvidence f={f} />}
    </div>
  );
}
