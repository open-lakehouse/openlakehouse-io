import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, waitFor } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { Seo } from "@/components/Seo";
import { socialCardFor } from "@/lib/seo";

// Mounts Seo and reads the tags Helmet writes into the document head.
const renderHead = (props: Partial<Parameters<typeof Seo>[0]> & { path: string }) => {
  render(
    <HelmetProvider>
      <Seo title="Page" description="A page" {...props} />
    </HelmetProvider>,
  );
  const meta = (selector: string) => document.head.querySelector(selector)?.getAttribute("content");
  return { meta, ready: () => waitFor(() => expect(meta('meta[property="og:title"]')).toBeTruthy()) };
};

describe("Seo social image", () => {
  afterEach(cleanup);

  it("falls back to the section card with its size and alt text", async () => {
    const { meta, ready } = renderHead({ path: "/learn/getting-started" });
    await ready();
    expect(meta('meta[property="og:image"]')).toBe("https://openlakehouse.io/og/learn-getting-started.jpg");
    expect(meta('meta[property="og:image:width"]')).toBe("1200");
    expect(meta('meta[property="og:image:height"]')).toBe("630");
    expect(meta('meta[property="og:image:alt"]')).toBe("Page");
    expect(meta('meta[name="twitter:card"]')).toBe("summary_large_image");
    expect(meta('meta[name="twitter:image"]')).toBe("https://openlakehouse.io/og/learn-getting-started.jpg");
  });

  it("uses the site default card for pages outside a section", () => {
    expect(socialCardFor("/")).toBe("/og/default.jpg");
    expect(socialCardFor("/faq")).toBe("/og/default.jpg");
    expect(socialCardFor("/blog/category/iceberg/")).toBe("/og/blog-iceberg.jpg");
  });

  it("keeps an explicit image and omits dimensions it does not know", async () => {
    const { meta, ready } = renderHead({ path: "/blog/agentic/some-post", image: "/assets/thumbnail-x.jpg" });
    await ready();
    expect(meta('meta[property="og:image"]')).toBe("https://openlakehouse.io/assets/thumbnail-x.jpg");
    expect(document.head.querySelector('meta[property="og:image:width"]')).toBeNull();
    expect(document.head.querySelector('meta[property="og:image:height"]')).toBeNull();
  });
});
