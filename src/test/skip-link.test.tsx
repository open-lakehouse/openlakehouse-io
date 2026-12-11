import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { AppRoutes } from "@/AppRoutes";
import { SkipLink } from "@/components/SkipLink";
import { ThemeProvider } from "@/components/ThemeProvider";
import { TooltipProvider } from "@/components/ui/tooltip";

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : path.endsWith(".tsx") ? [path] : [];
  });

describe("skip link", () => {
  it("is the first link on a page and targets the main landmark", () => {
    render(
      <HelmetProvider>
        <ThemeProvider>
          <TooltipProvider>
            <MemoryRouter initialEntries={["/no-such-page"]}>
              <AppRoutes />
            </MemoryRouter>
          </TooltipProvider>
        </ThemeProvider>
      </HelmetProvider>,
    );
    const first = document.querySelector("a");
    expect(first?.textContent).toBe("Skip to content");
    expect(first?.getAttribute("href")).toBe("#main-content");
    expect(document.getElementById("main-content")?.tagName).toBe("MAIN");
  });

  it("renders as a link to the main landmark", () => {
    render(<SkipLink />);
    expect(screen.getByRole("link", { name: "Skip to content" })).toHaveAttribute("href", "#main-content");
  });

  it("gives every page that renders a main element the main-content id", () => {
    const pagesDir = resolve(__dirname, "../pages");
    const missing = walk(pagesDir).filter((file) => {
      const source = readFileSync(file, "utf8");
      return /<main\b/.test(source) && !source.includes('id="main-content"');
    });
    expect(missing).toEqual([]);
  });
});
