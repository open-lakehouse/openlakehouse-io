import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { DialogTitle } from "@/components/ui/dialog";
import { SEARCH_INDEX } from "@/content/search-index";
import { CATALOG_TYPES, type SearchEntry } from "@/lib/search-index";

// With no query the dialog shows a sample of each type; the full list is one
// keystroke away.
const SAMPLE_PER_TYPE = 4;

const groups = CATALOG_TYPES.map((type) => ({
  type,
  entries: SEARCH_INDEX.filter((e) => e.type === type),
})).filter((g) => g.entries.length > 0);

/** Loaded on first open by SearchButton, so cmdk and the index stay out of the entry bundle. */
const SearchDialog = ({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const searching = query.trim().length > 0;

  const close = () => {
    setQuery("");
    onOpenChange(false);
  };

  const choose = (entry: SearchEntry) => {
    close();
    if (entry.external) window.open(entry.url, "_blank", "noopener,noreferrer");
    else navigate(entry.url);
  };

  return (
    <CommandDialog
      open={open}
      onOpenChange={(next) => (next ? onOpenChange(true) : close())}
    >
      <DialogTitle className="sr-only">Search the Open Lakehouse</DialogTitle>
      <CommandInput
        placeholder="Search posts, episodes, talks and guides…"
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        <CommandEmpty>No matches for “{query.trim()}”.</CommandEmpty>
        {groups.map(({ type, entries }) => (
          <CommandGroup key={type} heading={type}>
            {(searching ? entries : entries.slice(0, SAMPLE_PER_TYPE)).map((entry) => (
              <CommandItem
                key={entry.url}
                value={entry.url}
                keywords={[entry.title, entry.description, ...entry.tags]}
                onSelect={() => choose(entry)}
                className="items-start gap-2"
              >
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="flex min-w-0 items-center gap-1.5 font-medium">
                    <span className="truncate">{entry.title}</span>
                    {entry.external && <ExternalLink aria-hidden="true" className="h-3 w-3 shrink-0 text-muted-foreground" />}
                  </span>
                  {entry.description && (
                    <span className="truncate text-xs text-muted-foreground">{entry.description}</span>
                  )}
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
    </CommandDialog>
  );
};

export default SearchDialog;
