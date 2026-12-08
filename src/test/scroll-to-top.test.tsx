import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Link, MemoryRouter } from "react-router-dom";
import { ScrollToTop } from "@/components/ScrollToTop";

const scrollIntoView = vi.fn();
const originalScrollIntoView = Element.prototype.scrollIntoView;

beforeEach(() => {
  scrollIntoView.mockClear();
  Element.prototype.scrollIntoView = scrollIntoView;
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});

afterEach(() => {
  Element.prototype.scrollIntoView = originalScrollIntoView;
  vi.restoreAllMocks();
});

const renderAt = (url: string) => render(
  <MemoryRouter initialEntries={[url]}>
    <ScrollToTop />
    <div id="group-batch">Batch</div>
    <div id="industries">Industries</div>
    <div id="More patterns">More patterns</div>
    <Link to="/reference-architectures#industries">Browse industries</Link>
    <Link to="/blog">Blog</Link>
  </MemoryRouter>,
);

describe("route scrolling", () => {
  it("scrolls routes without fragments to the top", async () => {
    renderAt("/blog");
    await waitFor(() => expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: "auto" }));
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("scrolls section links into view instead of resetting to the top", async () => {
    renderAt("/reference-architectures#group-batch");
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledOnce());
    expect(scrollIntoView.mock.instances[0]).toBe(document.getElementById("group-batch"));
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it("scrolls after navigating to another fragment on the same route", async () => {
    renderAt("/reference-architectures#group-batch");
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByRole("link", { name: "Browse industries" }));
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(2));
    expect(scrollIntoView.mock.instances[1]).toBe(document.getElementById("industries"));
  });

  it("scrolls again when the current section is selected again", async () => {
    renderAt("/reference-architectures#industries");
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByRole("link", { name: "Browse industries" }));
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(2));
  });

  it("decodes fragment ids", async () => {
    renderAt("/reference-architectures#More%20patterns");
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledOnce());
    expect(scrollIntoView.mock.instances[0]).toBe(document.getElementById("More patterns"));
  });

  it("falls back to the top for a missing or malformed fragment", async () => {
    renderAt("/reference-architectures#%E0%A4%A");
    await waitFor(() => expect(window.scrollTo).toHaveBeenCalledOnce());
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("returns to the top on the next route without a fragment", async () => {
    renderAt("/reference-architectures#industries");
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByRole("link", { name: "Blog" }));
    await waitFor(() => expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: "auto" }));
  });
});
