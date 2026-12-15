import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useResolvedTheme } from "@/components/ThemeProvider";
import { DISCUSSIONS_URL, GISCUS_ORIGIN, GISCUS_SCRIPT_URL, giscusAttributes } from "@/lib/giscus";

export const DISCUSSION_ID = "discussion";

/**
 * Comment thread under a piece of content. The giscus script is only created
 * once the thread scrolls near the viewport, and only in an effect, so
 * prerendered HTML and crawlers never trigger it.
 */
export const Discussion = () => {
  // Remount per route: giscus maps the thread by pathname at load time, and a
  // remount also resets the lazy-load so the next page loads on scroll too.
  const { pathname } = useLocation();
  return <DiscussionThread key={pathname} />;
};

const DiscussionThread = () => {
  const theme = useResolvedTheme();
  const hostRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [failed, setFailed] = useState(false);

  // Read by the injection effect so theme changes do not reload the thread.
  const themeRef = useRef(theme);
  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px 0px" },
    );
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!inView || !host) return;
    const script = document.createElement("script");
    script.src = GISCUS_SCRIPT_URL;
    script.async = true;
    script.crossOrigin = "anonymous";
    for (const [name, value] of Object.entries(giscusAttributes(themeRef.current))) {
      script.setAttribute(name, value);
    }
    script.onerror = () => setFailed(true);
    host.replaceChildren(script);
    return () => host.replaceChildren();
  }, [inView]);

  // giscus reads its theme from the iframe's messages, not from the page, so
  // a site theme switch has to be forwarded (see giscus.app "Configuration").
  useEffect(() => {
    const frame = hostRef.current?.querySelector<HTMLIFrameElement>("iframe.giscus-frame");
    frame?.contentWindow?.postMessage({ giscus: { setConfig: { theme } } }, GISCUS_ORIGIN);
  }, [theme]);

  return (
    <section
      id={DISCUSSION_ID}
      aria-labelledby="discussion-heading"
      className="mt-16 scroll-mt-24 border-t border-border pt-10"
    >
      <h2 id="discussion-heading" className="text-xl font-semibold tracking-tight">
        Discuss this on GitHub
      </h2>
      <div ref={hostRef} className={failed ? "giscus mt-6" : "giscus mt-6 min-h-[12rem]"} />
      {failed && (
        <p className="mt-4 text-sm text-muted-foreground">
          The comments could not load.{" "}
          <a
            href={DISCUSSIONS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline underline-offset-4"
          >
            Open the discussions on GitHub ↗
          </a>
        </p>
      )}
    </section>
  );
};
