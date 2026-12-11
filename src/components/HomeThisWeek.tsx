import { Link } from "react-router-dom";
import { MessageCircle, Play, Youtube } from "lucide-react";
import { blogPath, formatPostDate, getAuthor, posts } from "@/content/content";
import { SHOW, episodeNumber, episodePath, episodes, formatEpisodeDate, humanDuration } from "@/content/podcast";
import { videos } from "@/content/videos";

const latestEpisode = episodes[0];
const latestTalk = videos.find((video) => video.videoId && video.publishedAt);
const latestPosts = posts
  .filter((post) => post.status === "published")
  .sort((a, b) => b.date.localeCompare(a.date))
  .slice(0, 2);

const cardClass = "flex flex-col rounded-2xl border border-border bg-card p-5 shadow-card";
const eyebrowClass = "text-xs font-semibold uppercase tracking-widest text-primary";
const pillClass = "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors";

/** Three cards that change every week, so the first screen shows the community is active. */
export const HomeThisWeek = () => (
  <section
    aria-label="This week in the community"
    className="container relative z-20 -mt-12 grid gap-4 md:-mt-16 md:grid-cols-3"
  >
    {latestEpisode && (
      <article className={cardClass}>
        <div className="flex gap-4">
          {latestEpisode.image && (
            <img
              src={latestEpisode.image}
              alt={`${SHOW.title} cover art`}
              className="h-20 w-20 shrink-0 rounded-xl object-cover"
            />
          )}
          <div className="min-w-0">
            <p className={eyebrowClass}>New episode · #{episodeNumber(latestEpisode)}</p>
            <Link
              to={episodePath(latestEpisode)}
              className="mt-1 line-clamp-2 font-semibold leading-snug hover:underline"
            >
              {latestEpisode.title}
            </Link>
            <p className="mt-1 text-xs text-muted-foreground">
              {formatEpisodeDate(latestEpisode.date)}
              {latestEpisode.duration && ` · ${humanDuration(latestEpisode.duration)}`}
            </p>
          </div>
        </div>
        <div className="mt-auto flex gap-2 pt-4">
          <Link to={episodePath(latestEpisode)} className={`${pillClass} bg-primary text-primary-foreground hover:bg-primary/90`}>
            <Play aria-hidden="true" className="h-3.5 w-3.5" /> Listen
          </Link>
          <Link to={SHOW.path} className={`${pillClass} border border-border hover:border-primary`}>
            <MessageCircle aria-hidden="true" className="h-3.5 w-3.5" /> All episodes
          </Link>
        </div>
      </article>
    )}

    {latestTalk && (
      <article className={cardClass}>
        <p className={eyebrowClass}>Latest talk · {latestTalk.channel}</p>
        <a
          href={`https://www.youtube.com/watch?v=${latestTalk.videoId}`}
          target="_blank"
          rel="noopener noreferrer"
          className="group mt-3 flex gap-4"
        >
          <span className="relative h-20 w-32 shrink-0 overflow-hidden rounded-xl bg-muted">
            <img
              src={`https://i.ytimg.com/vi/${latestTalk.videoId}/mqdefault.jpg`}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover"
            />
            <span className="absolute inset-0 grid place-items-center bg-navy-900/20 transition-colors group-hover:bg-navy-900/40">
              <Play aria-hidden="true" className="h-6 w-6 fill-white text-white" />
            </span>
          </span>
          <span className="min-w-0">
            <span className="line-clamp-3 font-semibold leading-snug group-hover:underline">{latestTalk.title}</span>
            {latestTalk.duration && (
              <span className="mt-1 block text-xs text-muted-foreground">{latestTalk.duration}</span>
            )}
          </span>
        </a>
        <a
          href={SHOW.youtubeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`${pillClass} mt-auto w-fit border border-border hover:border-primary`}
        >
          <Youtube aria-hidden="true" className="h-3.5 w-3.5" /> More talks on YouTube
        </a>
      </article>
    )}

    {latestPosts.length > 0 && (
      <article className={cardClass}>
        <p className={eyebrowClass}>Fresh on the blog</p>
        <ul className="mt-3 space-y-3">
          {latestPosts.map((post) => (
            <li key={`${post.category}/${post.slug}`}>
              <Link to={blogPath(post)} className="line-clamp-2 text-sm font-semibold hover:underline">
                {post.title}
              </Link>
              <p className="text-xs text-muted-foreground">
                {getAuthor(post.authorSlug)?.name ?? "Open Lakehouse"} · {formatPostDate(post.date)}
              </p>
            </li>
          ))}
        </ul>
        <Link to="/blog" className={`${pillClass} mt-auto w-fit border border-border hover:border-primary`}>
          Read the blog
        </Link>
      </article>
    )}
  </section>
);
