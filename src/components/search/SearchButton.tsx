import { lazy, Suspense, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";

// The import is shared by the lazy component and the hover/focus preload, so
// the first open after hovering the button doesn't wait on the network.
const loadDialog = () => import("./SearchDialog");
const SearchDialog = lazy(loadDialog);

/** Header search button and the Cmd/Ctrl-K shortcut that opens the same dialog. */
export const SearchButton = () => {
  const [open, setOpen] = useState(false);
  // Once opened, keep the dialog mounted so closing animates and reopening is instant.
  const [loaded, setLoaded] = useState(false);

  const setDialogOpen = (next: boolean) => {
    if (next) setLoaded(true);
    setOpen(next);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setLoaded(true);
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="rounded-full"
        aria-label="Search"
        aria-keyshortcuts="Control+K Meta+K"
        title="Search (Ctrl K / ⌘K)"
        onPointerEnter={loadDialog}
        onFocus={loadDialog}
        onClick={() => setDialogOpen(true)}
      >
        <Search className="h-4 w-4" />
      </Button>
      {loaded && (
        <Suspense fallback={null}>
          <SearchDialog open={open} onOpenChange={setDialogOpen} />
        </Suspense>
      )}
    </>
  );
};
