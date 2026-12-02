import { useEffect, useId, useState } from "react";

/**
 * A Mermaid diagram from a ```mermaid fence (see scripts/remark-mermaid.mjs).
 * Prerendered HTML and no-JS readers get the diagram source; the browser swaps
 * in the rendered SVG. mermaid is loaded on demand, only on pages that use it,
 * and re-rendered when the site theme changes.
 */
// mermaid keeps global state and its render() is not safe to run concurrently: every diagram on a page,
// plus a re-render when the theme class lands on <html> (dark mode), used to overlap and leave diagrams as
// source with no error. All renders go through this one queue.
let queue: Promise<unknown> = Promise.resolve();
let renderCount = 0;
const enqueue = <T,>(task: () => Promise<T>): Promise<T> => {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
};

export const Mermaid = ({ chart }: { chart: string }) => {
  const id = `mermaid-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [svg, setSvg] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let lastTheme: string | null = null;
    let latest = 0;
    const render = async () => {
      const dark = document.documentElement.classList.contains("dark");
      const theme = dark ? "dark" : "default";
      if (theme === lastTheme) return; // the observer also fires for unrelated class changes
      lastTheme = theme;
      const mine = ++latest;
      try {
        const out = await enqueue(async () => {
          const { default: mermaid } = await import("mermaid");
          mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme });
          return mermaid.render(`${id}-${++renderCount}`, chart);
        });
        if (!cancelled && mine === latest) {
          setSvg(out.svg);
          setFailed(false);
        }
      } catch (err) {
        console.error("Mermaid render failed", err);
        if (!cancelled && mine === latest) setFailed(true);
      }
    };
    render();
    const observer = new MutationObserver(render);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [chart, id]);

  if (svg && !failed) {
    return (
      <figure
        className="my-8 flex justify-center overflow-x-auto [&_svg]:h-auto [&_svg]:max-w-full"
        role="img"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
    );
  }
  return (
    <pre className="my-8 overflow-x-auto rounded-lg border border-border bg-muted p-4 text-sm">
      <code>{chart}</code>
    </pre>
  );
};
