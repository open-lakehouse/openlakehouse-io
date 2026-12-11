import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { allPosts } from "@/content/content";
import { githubSourceUrl, REPO_WEB_URL } from "@/lib/github";

describe("Edit this page on GitHub", () => {
  it("opens the editor for MDX and the blob view for code", () => {
    expect(githubSourceUrl("src/content/posts/x/index.mdx")).toBe(`${REPO_WEB_URL}/edit/main/src/content/posts/x/index.mdx`);
    expect(githubSourceUrl("src/pages/TechnologyCategory.tsx")).toBe(`${REPO_WEB_URL}/blob/main/src/pages/TechnologyCategory.tsx`);
  });

  it("points every post at a file that exists in the repo", () => {
    const withSource = allPosts.filter((p) => p.sourcePath);
    expect(withSource.length).toBe(allPosts.length);
    for (const post of withSource) {
      expect(existsSync(resolve(__dirname, "../..", post.sourcePath!)), post.sourcePath).toBe(true);
    }
  });
});
