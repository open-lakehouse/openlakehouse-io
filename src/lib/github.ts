export const REPO_WEB_URL = "https://github.com/open-lakehouse/openlakehouse-io";

/**
 * GitHub page for a source file in this repo. MDX opens the editor; code and
 * data files (TSX, TS) open the blob view, where the editor is one click away.
 */
export const githubSourceUrl = (repoPath: string) =>
  `${REPO_WEB_URL}/${repoPath.endsWith(".mdx") ? "edit" : "blob"}/main/${repoPath}`;
