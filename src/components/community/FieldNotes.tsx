import fieldNotesData from "@/content/community/field-notes.json";
import { formatPostDate } from "@/content/content";
import { GISCUS_REPO } from "@/lib/giscus";

/** One entry of field-notes.json, written by scripts/sync-field-notes.mjs. */
export type FieldNote = {
  title: string;
  url: string;
  author: string;
  avatar: string | null;
  createdAt: string;
  excerpt: string;
};

const SHOW_AND_TELL_URL = `https://github.com/${GISCUS_REPO}/discussions/categories/show-and-tell`;

/** Renders nothing while the generated list is empty. */
export const FieldNotes = ({ items = fieldNotesData as FieldNote[] }: { items?: FieldNote[] }) => {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="field-notes-heading" className="container pb-20 md:pb-28">
      <div className="mb-10 max-w-3xl">
        <p className="text-sm font-medium uppercase tracking-widest text-primary">Field notes</p>
        <h2 id="field-notes-heading" className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">
          What people are building
        </h2>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
          Recent Show and tell posts from the community discussions.
        </p>
      </div>
      <ul className="grid gap-4 md:grid-cols-2">
        {items.map((note) => (
          <li key={note.url}>
            <a
              href={note.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-full flex-col gap-3 rounded-xl border border-border bg-card p-6 transition-colors hover:border-primary/40 hover:bg-secondary/60"
            >
              <span className="text-lg font-semibold leading-snug tracking-tight">{note.title}</span>
              <span className="text-sm leading-relaxed text-muted-foreground">{note.excerpt}</span>
              <span className="mt-auto flex items-center gap-2 pt-2 text-xs text-muted-foreground">
                {note.avatar && <img src={note.avatar} alt="" width={20} height={20} loading="lazy" className="h-5 w-5 rounded-full" />}
                <span>{note.author}</span>
                <span aria-hidden="true">·</span>
                <time dateTime={note.createdAt}>{formatPostDate(note.createdAt, "long")}</time>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <a
        href={SHOW_AND_TELL_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline underline-offset-4"
      >
        All Show and tell posts ↗
      </a>
    </section>
  );
};
