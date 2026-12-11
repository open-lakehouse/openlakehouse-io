/**
 * Field Notes: the sync script maps GitHub discussions into the committed JSON
 * shape, and the component shows nothing until that file has entries. The
 * GraphQL call is faked, so the test never reaches GitHub.
 */
import { describe, it, expect } from "vitest";
import { renderToString } from "react-dom/server";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { excerpt, fetchFieldNotes, toFieldNotes } from "../../scripts/sync-field-notes.mjs";
import { FieldNotes, type FieldNote } from "@/components/community/FieldNotes";
import fieldNotes from "@/content/community/field-notes.json";

const fixtureNodes = [
  {
    title: "Iceberg on a laptop",
    url: "https://github.com/open-lakehouse/open-lakehouse/discussions/101",
    createdAt: "2026-11-02T10:00:00Z",
    body: "I ran [the stack](https://example.com) in **Docker** with `make up`. " + "It worked well. ".repeat(20),
    author: { login: "ada", avatarUrl: "https://avatars.example/ada" },
  },
  {
    title: "Deleted account demo",
    url: "https://github.com/open-lakehouse/open-lakehouse/discussions/102",
    createdAt: "2026-11-03T10:00:00Z",
    body: "",
    author: null,
  },
];

describe("field-notes sync", () => {
  it("commits an empty list so the feed renders nothing until synced", () => {
    expect(fieldNotes).toEqual([]);
  });

  it("maps discussions to the committed shape and strips markdown from excerpts", () => {
    const [first, second] = toFieldNotes(fixtureNodes);
    expect(Object.keys(first).sort()).toEqual(["author", "avatar", "createdAt", "excerpt", "title", "url"]);
    expect(first.author).toBe("ada");
    expect(first.avatar).toBe("https://avatars.example/ada");
    expect(first.excerpt.startsWith("I ran the stack in Docker with make up.")).toBe(true);
    expect(first.excerpt.endsWith("…")).toBe(true);
    expect(second).toMatchObject({ author: "ghost", avatar: null, excerpt: "" });
  });

  it("truncates excerpts at a word boundary", () => {
    const out = excerpt("word ".repeat(100));
    expect(out.length).toBeLessThanOrEqual(181);
    expect(out.endsWith("word…")).toBe(true);
  });

  it("queries Show and tell with the bearer token and category id", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fakeFetch = async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return new Response(JSON.stringify({ data: { repository: { discussions: { nodes: fixtureNodes } } } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    };
    const notes = await fetchFieldNotes({ token: "test-token", fetchImpl: fakeFetch, limit: 5 });
    expect(notes).toHaveLength(2);
    expect(calls[0].url).toBe("https://api.github.com/graphql");
    expect((calls[0].init.headers as Record<string, string>).authorization).toBe("bearer test-token");
    const body = JSON.parse(String(calls[0].init.body));
    expect(body.variables).toEqual({
      owner: "open-lakehouse",
      name: "open-lakehouse",
      categoryId: "DIC_kwDOSiSuVc4DBMYM",
      first: 5,
    });
  });

  it("fails loudly on GraphQL errors instead of writing partial data", async () => {
    const fakeFetch = async () =>
      new Response(JSON.stringify({ errors: [{ message: "Bad credentials" }] }), { status: 200 });
    await expect(fetchFieldNotes({ token: "bad", fetchImpl: fakeFetch })).rejects.toThrow("Bad credentials");
  });

  it("exits without network or file changes when GITHUB_TOKEN is absent", () => {
    const result = spawnSync(process.execPath, [resolve("scripts/sync-field-notes.mjs")], {
      env: { PATH: process.env.PATH ?? "" },
      encoding: "utf8",
    });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("GITHUB_TOKEN not set");
  });
});

describe("FieldNotes component", () => {
  it("renders nothing for an empty list", () => {
    expect(renderToString(<FieldNotes items={[]} />)).toBe("");
  });

  it("renders each note as a link to its discussion", () => {
    const items: FieldNote[] = toFieldNotes(fixtureNodes);
    const html = renderToString(<FieldNotes items={items} />);
    expect(html).toContain("Iceberg on a laptop");
    expect(html).toContain('href="https://github.com/open-lakehouse/open-lakehouse/discussions/101"');
    expect(html).toContain("Deleted account demo");
  });
});
