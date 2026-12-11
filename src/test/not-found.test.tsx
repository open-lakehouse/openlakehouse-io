import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import NotFound from "@/pages/NotFound";
import { ThemeProvider } from "@/components/ThemeProvider";

describe("404 page", () => {
  it("explains the miss and links to the main sections", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <HelmetProvider>
        <ThemeProvider>
          <MemoryRouter initialEntries={["/missing"]}>
            <Routes>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </MemoryRouter>
        </ThemeProvider>
      </HelmetProvider>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "This page drifted off the lake" })).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Popular sections" });
    for (const [label, href] of [["Learn", "/learn"], ["Blog", "/blog"], ["Podcast", "/podcast"], ["Community", "/community"]]) {
      expect(nav.querySelector(`a[href="${href}"]`)?.textContent).toContain(label);
    }
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
    vi.restoreAllMocks();
  });
});
