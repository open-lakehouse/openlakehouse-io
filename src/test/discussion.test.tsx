/**
 * The giscus embed must stay out of prerendered HTML, load only once it nears
 * the viewport, and fall back to the Discussions page when the script fails.
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import { renderToString } from "react-dom/server";
import { act, render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Discussion } from "@/components/Discussion";
import { DISCUSSIONS_URL, GISCUS_SCRIPT_URL, GISCUS_REPO_ID, GISCUS_CATEGORY_ID } from "@/lib/giscus";

type Observer = { callback: IntersectionObserverCallback };

// Why fake: jsdom has no IntersectionObserver, and the lazy-load trigger is the
// behaviour under test. The fake lets a test decide when the thread is in view.
function stubIntersectionObserver() {
  const observers: Observer[] = [];
  class FakeIntersectionObserver {
    constructor(callback: IntersectionObserverCallback) {
      observers.push({ callback });
    }
    observe() {}
    disconnect() {}
    unobserve() {}
    takeRecords() {
      return [];
    }
  }
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
  return observers;
}

const mountAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Discussion />
    </MemoryRouter>,
  );

describe("Discussion", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    document.querySelectorAll('script[src="https://giscus.app/client.js"]').forEach((s) => s.remove());
  });

  it("renders the heading but no script during prerender", () => {
    const html = renderToString(
      <MemoryRouter initialEntries={["/blog/x/y"]}>
        <Discussion />
      </MemoryRouter>,
    );
    expect(html).toContain("Discuss this on GitHub");
    expect(html).not.toContain("giscus.app/client.js");
  });

  it("injects giscus with the site's repo and pathname mapping once in view", () => {
    const observers = stubIntersectionObserver();
    const { container } = mountAt("/blog/x/y");
    expect(container.querySelector(`script[src="${GISCUS_SCRIPT_URL}"]`)).toBeNull();

    act(() => observers[0].callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));

    const script = container.querySelector(`script[src="${GISCUS_SCRIPT_URL}"]`);
    expect(script).not.toBeNull();
    expect(script!.getAttribute("data-repo-id")).toBe(GISCUS_REPO_ID);
    expect(script!.getAttribute("data-category-id")).toBe(GISCUS_CATEGORY_ID);
    expect(script!.getAttribute("data-mapping")).toBe("pathname");
    expect(script!.getAttribute("data-strict")).toBe("1");
    expect(script!.getAttribute("data-reactions-enabled")).toBe("1");
    expect(script!.getAttribute("data-theme")).toBe("light");
  });

  it("shows a link to the Discussions page when the script fails", () => {
    // Without IntersectionObserver the thread loads straight away.
    vi.stubGlobal("IntersectionObserver", undefined);
    const { container, getByText } = mountAt("/blog/x/y");
    const script = container.querySelector(`script[src="${GISCUS_SCRIPT_URL}"]`) as HTMLScriptElement;
    expect(script).not.toBeNull();
    act(() => {
      script.dispatchEvent(new Event("error"));
    });
    const link = getByText("Open the discussions on GitHub ↗").closest("a");
    expect(link?.getAttribute("href")).toBe(DISCUSSIONS_URL);
  });
});
