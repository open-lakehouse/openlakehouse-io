import { Link, useParams, Navigate } from "react-router-dom";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { MdxProvider } from "@/components/MdxProvider";
import { Seo } from "@/components/Seo";
import { PostCardLink } from "@/components/PostCardLink";
import { getAuthor, postsByAuthor, formatCategory, externalLabel } from "@/content/content";
import { canonicalUrl } from "@/lib/seo";
import { SHOW, episodeTitle, episodePath, episodesHostedBy, formatEpisodeDate } from "@/content/podcast";

const AuthorPage = () => {
  const { slug } = useParams();
  const author = slug ? getAuthor(slug) : null;
  if (!author) return <Navigate to="/blog" replace />;

  const Bio = author.Component;
  const list = postsByAuthor(author.slug);
  const hosted = episodesHostedBy(author.slug);

  const sameAs: string[] = [];
  if (author.twitter) sameAs.push(`https://x.com/${author.twitter}`);
  if (author.github) sameAs.push(`https://github.com/${author.github}`);
  if (author.linkedin) sameAs.push(`https://www.linkedin.com/in/${author.linkedin}/`);

  const personLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: author.name,
    url: canonicalUrl(`/authors/${author.slug}`),
    jobTitle: author.role,
    image: author.avatar,
    sameAs,
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Seo
        title={`${author.name}${author.role ? ` — ${author.role}` : ""}`}
        description={`Posts by ${author.name} on the Open Lakehouse${author.role ? `. ${author.role}.` : "."}`}
        path={`/authors/${author.slug}`}
        type="profile"
        image={author.avatar}
        jsonLd={personLd}
      />
      <SiteHeader />
      <main className="flex-1 container py-16 md:py-24 max-w-4xl">
        <div className="break-words">
          <div className="flex items-center gap-4 md:gap-5">
            {author.avatar && (
              <img src={author.avatar} alt={`Portrait of ${author.name}, author at Open Lakehouse Guide Hub`} className="h-16 w-16 md:h-20 md:w-20 shrink-0 rounded-full border border-border" />
            )}
            <h1 className="min-w-0 text-4xl md:text-5xl font-semibold tracking-tight">{author.name}</h1>
          </div>
          <div className="mt-4">
            {author.role && <p className="text-muted-foreground">{author.role}</p>}
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm [&>a]:min-w-0">
              {author.twitter && (
                <a href={`https://x.com/${author.twitter}`} target="_blank" rel="noreferrer"
                   className="text-primary hover:underline">@{author.twitter}</a>
              )}
              {author.github && (
                <a href={`https://github.com/${author.github}`} target="_blank" rel="noreferrer"
                   className="text-primary hover:underline">github.com/{author.github}</a>
              )}
              {author.linkedin && (
                <a href={`https://www.linkedin.com/in/${author.linkedin}/`} target="_blank" rel="noreferrer"
                   className="text-primary hover:underline">LinkedIn</a>
              )}
            </div>
          </div>
        </div>

        <article className="prose prose-neutral dark:prose-invert mt-10 max-w-none">
          <MdxProvider>
            <Bio />
          </MdxProvider>
        </article>

        <section className="mt-16">
          <h2 className="text-2xl font-semibold tracking-tight mb-6">Posts by {author.name}</h2>
          <div className="grid gap-4">
            {list.map((p) => (
              <PostCardLink key={`${p.category}/${p.slug}`} post={p}
                    className="group flex items-baseline justify-between gap-4 border-b border-border py-4 hover:text-primary transition-colors">
                <span className="font-medium">{p.title}</span>
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {formatCategory(p.category)} · {new Date(p.date).toLocaleDateString(undefined, { timeZone: "UTC" })}
                  {p.externalUrl && ` · ${externalLabel(p)} ↗`}
                </span>
              </PostCardLink>
            ))}
            {list.length === 0 && <p className="text-muted-foreground">No posts yet.</p>}
          </div>
        </section>

        {hosted.length > 0 && (
          <section className="mt-16">
            <h2 className="text-2xl font-semibold tracking-tight mb-2">Episodes hosted by {author.name}</h2>
            <p className="text-sm text-muted-foreground mb-6">{SHOW.title}, hosted by {SHOW.hostNames.join(" and ")}.</p>
            <div className="grid gap-4">
              {hosted.map((e) => (
                <Link
                  key={e.slug}
                  to={episodePath(e)}
                  className="group flex items-baseline justify-between gap-4 border-b border-border py-4 hover:text-primary transition-colors"
                >
                  <span className="font-medium">{episodeTitle(e)}</span>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">{formatEpisodeDate(e.date)}</span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  );
};

export default AuthorPage;
