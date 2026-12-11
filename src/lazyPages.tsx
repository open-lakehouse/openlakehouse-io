import { lazyWithPreload } from "@/lib/lazyWithPreload";
import { loadWriteup } from "@/content/podcast";
import { getPost, preloadPostBody } from "@/content/content";

export const SparkMatrix = lazyWithPreload(() => import("./pages/projects/SparkMatrix.tsx"));
export const SparkMatrixTable = lazyWithPreload(() => import("./pages/projects/SparkMatrixTable.tsx"));
export const SparkMatrixMethod = lazyWithPreload(() => import("./pages/projects/SparkMatrixMethod.tsx"));
export const SparkMatrixFaq = lazyWithPreload(() => import("./pages/projects/SparkMatrixFaq.tsx"));

/** Load the chunk for a path before the first render. */
export function preloadFor(pathname: string): Promise<unknown> {
  if (/^\/spark-matrix\/table\/?$/.test(pathname)) return SparkMatrixTable.preload();
  if (/^\/spark-matrix\/method\/?$/.test(pathname)) return SparkMatrixMethod.preload();
  if (/^\/spark-matrix\/faq\/?$/.test(pathname)) return SparkMatrixFaq.preload();
  if (/^\/spark-matrix\/?$/.test(pathname)) return SparkMatrix.preload();
  // Episode write-ups are per-episode chunks; load before mount so the
  // prerendered article isn't replaced by an empty one on a direct visit.
  const episode = pathname.match(/^\/podcast\/([a-z0-9-]+)\/?$/);
  if (episode) return loadWriteup(episode[1]);
  // Same for post bodies (one chunk per post).
  const post = pathname.match(/^\/(blog|learn)\/([^/]+)\/([^/]+)\/?$/);
  if (post) {
    const found = getPost(post[2], post[3]);
    if (found) return preloadPostBody(found);
  }
  return Promise.resolve();
}
