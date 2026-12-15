import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Clock, Headphones, Mic, Rss, Youtube } from "lucide-react";
import { YouTubeEmbed } from "@/components/YouTubeEmbed";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Seo } from "@/components/Seo";
import { getAuthor } from "@/content/content";
import { SHOW, episodeNumber, episodes, episodePath, formatEpisodeDate, humanDuration, seriesJsonLd, episodeTitle, writeupFor, youtubeFor } from "@/content/podcast";
import { SITE_URL } from "@/lib/seo";

const breadcrumbJsonLd = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
    { "@type": "ListItem", position: 2, name: "Podcast", item: `${SITE_URL}${SHOW.path}` },
  ],
};

const LISTEN = [
  { label: "Spotify", href: SHOW.spotifyUrl, Icon: Headphones },
  { label: "Apple Podcasts", href: SHOW.appleUrl, Icon: Headphones },
  { label: "YouTube", href: SHOW.youtubeUrl, Icon: Youtube },
  { label: "RSS", href: SHOW.rssUrl, Icon: Rss },
] as const;

/** Spotify, Apple, YouTube and RSS links. `tone="dark"` is for the show hero. */
export const ListenLinks = ({ className = "", tone = "light" }: { className?: string; tone?: "light" | "dark" }) => (
  <ul className={`flex flex-wrap gap-3 text-sm ${className}`}>
    {LISTEN.map(({ label, href, Icon }) => (
      <li key={label}>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={
            tone === "dark"
              ? "inline-flex h-10 items-center gap-2 rounded-full border border-white/40 px-5 font-semibold text-white transition-colors hover:bg-white/15"
              : "inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-background px-4 font-medium hover:border-primary/40 hover:bg-muted"
          }
        >
          <Icon aria-hidden="true" className="h-3.5 w-3.5" /> {label}
        </a>
      </li>
    ))}
  </ul>
);

const PodcastIndex = () => {
  const hosts = SHOW.hostSlugs.map(getAuthor).filter(Boolean);
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return episodes;
    return episodes.filter((e) => {
      const text = [episodeTitle(e), writeupFor(e)?.excerpt, e.summary, e.notesHtml].join(" ").toLowerCase();
      return terms.every((t) => text.includes(t));
    });
  }, [query]);
  const latest = episodes[0];
  const latestVideo = latest && youtubeFor(latest);
  const firstEpisode = episodes[episodes.length - 1];
  const since = firstEpisode
    ? new Date(firstEpisode.date).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })
    : undefined;
  return (
    <div className="min-h-screen flex flex-col">
      <Seo
        title={`${SHOW.title}: a weekly open source data engineering podcast`}
        description={SHOW.description}
        path={SHOW.path}
        image={episodes[0]?.image}
        jsonLd={[seriesJsonLd, breadcrumbJsonLd]}
      />
      <SiteHeader />
      <main className="flex-1">
        <section className="relative isolate overflow-hidden bg-hero-gradient text-white">
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-1/3 h-[28rem] w-[28rem] rounded-full bg-blue-500/20 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-green-500/15 blur-3xl" />
          <div className="container relative pb-16 pt-12 md:pb-24 md:pt-16">
            <nav aria-label="Breadcrumb" className="mb-10 text-sm text-white/70">
              <Link to="/" className="hover:text-white">Home</Link>
              <span className="mx-2">/</span>
              <span aria-current="page">Podcast</span>
            </nav>
            <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-16">
              {latest?.image && (
                <img
                  src={latest.image}
                  alt={`${SHOW.title} show art`}
                  className="mx-auto aspect-square w-full max-w-sm rounded-2xl object-cover shadow-[12px_12px_0_0_hsl(var(--navy-900)/0.6)] ring-1 ring-white/15 lg:mx-0 lg:max-w-none"
                />
              )}
              <header className="flex flex-col gap-6">
                <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.08em] text-green-300">
                  <Mic aria-hidden="true" className="h-4 w-4" /> Podcast
                </p>
                <h1 className="text-balance text-[clamp(2.5rem,5vw,4.25rem)] font-semibold leading-[1.02] tracking-[-0.035em] text-white">
                  {SHOW.title}
                </h1>
                <p className="max-w-2xl text-lg leading-relaxed text-white/80">{SHOW.tagline}</p>
                {hosts.length > 0 && (
                  <div className="pt-2">
                  <p className="mb-3 text-sm text-white/60">Hosted by</p>
                  <ul className="flex flex-wrap gap-x-8 gap-y-4">
                    {hosts.map((h) => (
                      <li key={h.slug} className="flex items-center gap-3">
                        {h.avatar ? (
                          <img src={h.avatar} alt="" className="h-12 w-12 rounded-full object-cover ring-2 ring-white/30" />
                        ) : (
                          <span aria-hidden="true" className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15 font-semibold">
                            {h.name.split(" ").map((w) => w[0]).join("")}
                          </span>
                        )}
                        <div className="text-sm">
                          <Link to={`/authors/${h.slug}`} className="font-semibold text-white underline-offset-4 hover:underline">
                            {h.name}
                          </Link>
                          {h.role && <p className="text-white/70">{h.role}</p>}
                        </div>
                      </li>
                    ))}
                  </ul>
                  </div>
                )}
                <ListenLinks tone="dark" className="pt-2" />
              </header>
            </div>
          </div>
        </section>

        {latest && (
          <section aria-labelledby="latest-heading" className="container py-16 md:py-20">
            <h2 id="latest-heading" className="mb-6 font-mono text-xs uppercase tracking-[0.08em] text-primary">
              Latest episode
            </h2>
            <article className="grid gap-8 rounded-2xl border border-border bg-card p-5 shadow-card md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:items-center md:gap-10 md:p-8">
              {latestVideo ? (
                <YouTubeEmbed videoId={latestVideo.id} title={episodeTitle(latest)} />
              ) : (
                latest.image && (
                  <img
                    src={latest.image}
                    alt=""
                    loading="lazy"
                    className="aspect-square w-full rounded-xl object-cover shadow-[8px_8px_0_0_hsl(var(--navy-900)/0.15)]"
                  />
                )
              )}
              <div className="flex flex-col gap-4">
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs uppercase tracking-[0.06em] text-muted-foreground">
                  <span>Episode {episodeNumber(latest)}</span>
                  <time dateTime={latest.date}>{formatEpisodeDate(latest.date)}</time>
                  {latest.duration && (
                    <span className="inline-flex items-center gap-1">
                      <Clock aria-hidden="true" className="h-3 w-3" /> {humanDuration(latest.duration)}
                    </span>
                  )}
                </p>
                <h3 className="text-2xl font-semibold leading-snug tracking-tight md:text-3xl">
                  <Link to={episodePath(latest)} className="hover:text-primary">{latest.title}</Link>
                </h3>
                <p className="leading-relaxed text-muted-foreground">{writeupFor(latest)?.excerpt ?? latest.summary}</p>
                {!latestVideo && (
                  <audio controls preload="none" className="w-full">
                    <source src={latest.audioUrl} type={latest.audioType} />
                    <a href={latest.audioUrl}>Download the episode</a>
                  </audio>
                )}
                <Link to={episodePath(latest)} className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline">
                  Write-up, notes and transcript <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </div>
            </article>
          </section>
        )}

        <section aria-labelledby="about-heading" className="border-t border-border/40 bg-secondary/40">
          <div className="container grid gap-10 py-16 md:grid-cols-[3fr_2fr] md:py-20">
            <div>
              <h2 id="about-heading" className="mb-4 text-2xl font-semibold tracking-tight">About the show</h2>
              <div className="flex flex-col gap-4 leading-relaxed text-muted-foreground">
                <p>
                  Every week Scott and I go through what changed in the open lakehouse: releases, votes and
                  proposals on the Apache dev lists, spec changes in Iceberg, Delta, Parquet and Arrow, and
                  the engines, catalogs and orchestrators built on top of them. We say when something is
                  still a proposal, and we fix it in writing when we got it wrong on air.
                </p>
                {since && <p>Weekly since {since}, with the occasional special when a week's news is mostly about AI.</p>}
              </div>
            </div>
            <div>
              <h2 className="mb-4 text-2xl font-semibold tracking-tight">Every episode has</h2>
              <ul className="flex list-disc flex-col gap-2 pl-5 text-muted-foreground">
                <li>The video on YouTube and the audio wherever you listen</li>
                <li>A write-up with links to the primary sources</li>
                <li>Show notes</li>
                <li>A full transcript you can search</li>
              </ul>
            </div>
          </div>
        </section>

        <section aria-labelledby="episodes-heading" className="container py-16 md:py-20">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="episodes-heading" className="text-3xl font-semibold tracking-tight md:text-4xl">All episodes</h2>
              <p className="mt-2 text-sm text-muted-foreground">{episodes.length} episodes</p>
            </div>
            <label className="w-full sm:w-72">
              <span className="sr-only">Search episodes</span>
              <input
                type="search"
                value={query}
                onChange={(ev) => setQuery(ev.target.value)}
                placeholder="Search episodes"
                className="h-10 w-full rounded-full border border-border bg-background px-4 text-sm outline-none focus:border-primary/60"
              />
            </label>
          </div>
          {shown.length === 0 && <p className="text-muted-foreground">No episode mentions that yet.</p>}
          <ol className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-card">
            {shown.map((e) => {
              const n = episodeNumber(e);
              return (
                <li key={e.guid} className="transition-colors hover:bg-muted/50">
                  <article className="flex gap-5 p-5 md:gap-7 md:p-6">
                    {e.image ? (
                      <img
                        src={e.image}
                        alt=""
                        loading="lazy"
                        className="h-20 w-20 shrink-0 rounded-xl object-cover shadow-[4px_4px_0_0_hsl(var(--navy-900)/0.15)] md:h-28 md:w-28"
                      />
                    ) : (
                      <span aria-hidden="true" className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-muted font-mono text-lg font-semibold md:h-28 md:w-28">
                        {n}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs uppercase tracking-[0.06em] text-muted-foreground">
                        <span>Episode {n}</span>
                        <time dateTime={e.date}>{formatEpisodeDate(e.date)}</time>
                        {e.duration && (
                          <span className="inline-flex items-center gap-1">
                            <Clock aria-hidden="true" className="h-3 w-3" /> {humanDuration(e.duration)}
                          </span>
                        )}
                      </p>
                      <h3 className="mt-1.5 text-lg font-semibold leading-snug tracking-tight md:text-xl">
                        <Link to={episodePath(e)} className="hover:text-primary">
                          {e.title}
                        </Link>
                      </h3>
                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground md:text-base">{e.summary}</p>
                    </div>
                  </article>
                </li>
              );
            })}
          </ol>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
};

export default PodcastIndex;
