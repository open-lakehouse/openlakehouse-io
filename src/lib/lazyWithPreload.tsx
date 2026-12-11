import { Suspense, lazy, type ComponentType, type ReactNode } from "react";

/**
 * A lazily loaded component with a preload() for callers that must render
 * synchronously (main.tsx before mount, the build-time prerender). Once the
 * chunk is loaded the component renders at once, so prerendered markup is not
 * replaced by a fallback.
 */
export function lazyWithPreload(
  factory: () => Promise<{ default: ComponentType<object> }>,
  fallback: ReactNode = <div className="min-h-screen" />,
) {
  let Loaded: ComponentType<object> | null = null;
  let loading: Promise<{ default: ComponentType<object> }> | null = null;
  const preload = () =>
    (loading ??= factory().then((m) => {
      Loaded = m.default;
      return m;
    }));
  const Lazy = lazy(preload);
  const Page = (props: Record<string, unknown>) =>
    Loaded ? (
      <Loaded {...props} />
    ) : (
      <Suspense fallback={fallback}>
        <Lazy {...props} />
      </Suspense>
    );
  return Object.assign(Page, { preload });
}
