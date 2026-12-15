// Loaded on first open of the search dialog (see SearchDialog.tsx), so the
// index is a separate chunk and stays out of the entry bundle.
import { buildSearchIndex } from "@/lib/search-index";
import { catalog } from "./catalog";

export const SEARCH_INDEX = buildSearchIndex(catalog);
