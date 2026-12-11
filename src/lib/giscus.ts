// Discussion threads are GitHub Discussions in the public org repo, rendered
// by giscus. The IDs below come from giscus.app's configurator for this repo.
// Threads only load after an org admin installs the giscus GitHub app on the
// repo; until then giscus shows its own install message and the fallback link.

export const GISCUS_REPO = "open-lakehouse/open-lakehouse";
export const GISCUS_REPO_ID = "R_kgDOSiSuVQ";
export const GISCUS_CATEGORY = "General";
export const GISCUS_CATEGORY_ID = "DIC_kwDOSiSuVc4DBMYJ";

export const GISCUS_SCRIPT_URL = "https://giscus.app/client.js";
export const GISCUS_ORIGIN = "https://giscus.app";

/** Where readers go when the embed cannot load. */
export const DISCUSSIONS_URL = `https://github.com/${GISCUS_REPO}/discussions`;

/**
 * Script attributes for giscus. One thread per pathname, matched strictly so a
 * title change never silently starts a new thread. Reactions are on because
 * they double as the "we run this" signal on reference architectures.
 */
export const giscusAttributes = (theme: "light" | "dark"): Record<string, string> => ({
  "data-repo": GISCUS_REPO,
  "data-repo-id": GISCUS_REPO_ID,
  "data-category": GISCUS_CATEGORY,
  "data-category-id": GISCUS_CATEGORY_ID,
  "data-mapping": "pathname",
  "data-strict": "1",
  "data-reactions-enabled": "1",
  "data-emit-metadata": "0",
  "data-input-position": "bottom",
  "data-theme": theme,
  "data-lang": "en",
  "data-loading": "lazy",
});
