import { Pencil } from "lucide-react";
import { githubSourceUrl } from "@/lib/github";

/** Link from a rendered page to the file it is built from. */
export const EditOnGitHub = ({ path }: { path: string }) => (
  <a
    href={githubSourceUrl(path)}
    className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
  >
    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
    Edit this page on GitHub
  </a>
);
