import type { Plugin } from "vite";
import fs from "node:fs";
import path from "node:path";
import fg from "fast-glob";
import matter from "gray-matter";

const VIRTUAL_ID = "virtual:post-frontmatter";
const RESOLVED_ID = `\0${VIRTUAL_ID}`;

/**
 * Serves every post's frontmatter as `virtual:post-frontmatter`, keyed like
 * import.meta.glob ("./posts/<dir>/<file>.mdx"). The site reads all post
 * metadata eagerly; importing the .mdx files for it would pull each compiled
 * body into the entry chunk. A virtual module is used rather than a `?meta`
 * query because the MDX plugin would compile such ids as MDX.
 */
export function postFrontmatterPlugin(contentDir = path.resolve("src/content")): Plugin {
  return {
    name: "post-frontmatter-only",
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : null;
    },
    load(id) {
      if (id !== RESOLVED_ID) return null;
      const files = fg.sync("posts/**/*.mdx", { cwd: contentDir }).sort();
      const meta = Object.fromEntries(
        files.map((f) => [`./${f}`, matter(fs.readFileSync(path.join(contentDir, f), "utf8")).data]),
      );
      return `export default ${JSON.stringify(meta)};`;
    },
    handleHotUpdate({ file, server }) {
      if (file.endsWith(".mdx") && file.startsWith(contentDir)) {
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID);
        if (mod) server.moduleGraph.invalidateModule(mod);
      }
    },
  };
}
