import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { absoluteUrl, socialCardFor } from "@/lib/seo";

// Pixelated at any size, so the sprites keep their edges in the small scene.
const pixel = { imageRendering: "pixelated" } as const;

const SECTIONS = [
  { to: "/learn", label: "Learn", blurb: "Guides and tutorials" },
  { to: "/blog", label: "Blog", blurb: "Releases and deep dives" },
  { to: "/podcast", label: "Podcast", blurb: "This Week in Open Lakehouse" },
  { to: "/community", label: "Community", blurb: "Meetups and masterclasses" },
];

const LostScene = () => (
  <div aria-hidden="true" className="relative mx-auto aspect-[4/3] w-full max-w-sm overflow-hidden rounded-2xl bg-hero-gradient shadow-card">
    <div className="absolute inset-x-0 bottom-0 h-[18%] bg-blue-800/70" />
    <img
      src="/assets/hero-sprite-pine-clean.png"
      alt=""
      style={pixel}
      className="absolute bottom-[16%] left-[12%] h-[66%] w-auto"
    />
    <img
      src="/assets/hero-sprite-flower-bush.png"
      alt=""
      style={pixel}
      className="absolute bottom-[16%] left-[46%] w-[20%] h-auto"
    />
    <img
      src="/assets/hero-sprite-dock.png"
      alt=""
      style={pixel}
      className="absolute bottom-[14%] right-[6%] w-[40%] h-auto"
    />
  </div>
);

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col">
      <Helmet>
        <title>Page not found — Open Lakehouse</title>
        <meta name="robots" content="noindex" />
        <meta property="og:title" content="Page not found — Open Lakehouse" />
        <meta property="og:image" content={absoluteUrl(socialCardFor("/"))} />
        <meta name="twitter:card" content="summary_large_image" />
      </Helmet>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex-1 flex items-center">
        <div className="container grid items-center gap-12 py-20 md:grid-cols-2 md:py-28">
          <div>
            <p className="text-sm font-medium uppercase tracking-widest text-green-800 dark:text-primary">404</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight md:text-5xl">This page drifted off the lake</h1>
            <p className="mt-4 text-lg text-muted-foreground">
              The link may be out of date, or the page may have moved. Try one of these instead.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/"
                className="inline-flex items-center rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                Back to home
              </Link>
            </div>
            <nav aria-label="Popular sections" className="mt-10 grid gap-3 sm:grid-cols-2">
              {SECTIONS.map((s) => (
                <Link
                  key={s.to}
                  to={s.to}
                  className="group rounded-2xl border border-border bg-card p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="font-semibold group-hover:text-primary">{s.label}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">{s.blurb}</span>
                </Link>
              ))}
            </nav>
          </div>
          <LostScene />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
};

export default NotFound;
