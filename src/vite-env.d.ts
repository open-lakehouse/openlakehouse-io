/// <reference types="vite/client" />

declare module "*.mdx" {
  import type { ComponentType } from "react";
  const Component: ComponentType<any>;
  export default Component;
}

declare module "virtual:post-frontmatter" {
  // Arbitrary YAML frontmatter; content.ts narrows each field where it is read.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const frontmatter: Record<string, Record<string, any> | undefined>;
  export default frontmatter;
}
