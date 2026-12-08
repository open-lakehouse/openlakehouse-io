import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { SiteHeader } from "@/components/SiteHeader";
import { ThemeProvider } from "@/components/ThemeProvider";
import { SITE_NAV } from "@/components/site-nav";
import { GUIDE_NAV } from "@/content/agentic";

const architectureTargets = [
  ["Batch architectures", "group-batch"],
  ["Streaming architectures", "group-streaming"],
  ["Platform architectures", "group-platform"],
  ["More patterns", "group-more-patterns"],
  ["Architecture board", "explorer"],
  ["By industry", "industries"],
];

/** Desktop dropdown links are named by their title followed by their description. */
const titled = (title: string) => (name: string) => name.startsWith(title);

const CurrentLocation = () => {
  const { pathname, hash } = useLocation();
  return <output aria-label="Current location">{pathname}{hash}</output>;
};

const renderHeader = (url = "/") => {
  render(
    <MemoryRouter initialEntries={[url]}>
      <ThemeProvider>
        <SiteHeader />
        <CurrentLocation />
      </ThemeProvider>
    </MemoryRouter>,
  );
  return within(screen.getByRole("navigation", { name: "Main navigation" }));
};

const openMobileNav = () => {
  fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
  return within(screen.getByRole("navigation", { name: "Mobile navigation" }));
};

type Scope = ReturnType<typeof within>;
/** Top-level entries in order: with every group collapsed, only these links are exposed. */
const topLevel = (nav: Scope) =>
  nav.getAllByRole("link").map((a) => `${a.textContent} -> ${a.getAttribute("href")}`);
const groupLinks = (nav: Scope, label: string) => {
  fireEvent.click(nav.getByRole("button", { name: `Expand ${label.toLowerCase()}` }));
  const links = within(nav.getByRole("region", { name: `${label} links` })).getAllByRole("link");
  return links.map((a) => `${a.querySelector("span")?.textContent ?? a.textContent} -> ${a.getAttribute("href")}`);
};

describe("desktop and mobile navigation parity", () => {
  it("shows the same top-level items in the same order", () => {
    const desktop = renderHeader();
    const mobile = openMobileNav();
    const expected = SITE_NAV.map((item) => `${item.label} -> ${item.href}`);
    expect(topLevel(desktop)).toEqual(expected);
    expect(topLevel(mobile)).toEqual(expected);
  });

  it("groups the same links under each dropdown", () => {
    const desktop = renderHeader();
    const mobile = openMobileNav();
    for (const item of SITE_NAV) {
      if (item.kind !== "group") continue;
      const expected = item.links.map((l) => `${l.title} -> ${l.href}`);
      expect(groupLinks(desktop, item.label), `desktop ${item.label}`).toEqual(expected);
      expect(groupLinks(mobile, item.label), `mobile ${item.label}`).toEqual(expected);
    }
  });

  it("puts every guide under Guides rather than at the top level", () => {
    renderHeader();
    const mobile = openMobileNav();
    const top = topLevel(mobile);
    for (const guide of GUIDE_NAV) expect(top).not.toContain(`${guide.label} -> ${guide.href}`);
    expect(groupLinks(mobile, "Guides")).toEqual(GUIDE_NAV.map((g) => `${g.label} -> ${g.href}`));
  });
});

describe("desktop navigation dropdowns", () => {
  it("keeps the architecture hub link and discloses links to its six sections", () => {
    const desktop = renderHeader();
    expect(desktop.getByRole("link", { name: "Architectures" })).toHaveAttribute("href", "/reference-architectures");
    expect(desktop.queryByRole("region", { name: "Architectures links" })).not.toBeInTheDocument();

    fireEvent.click(desktop.getByRole("button", { name: "Expand architectures" }));
    const panel = desktop.getByRole("region", { name: "Architectures links" });
    expect(desktop.getByRole("button", { name: "Collapse architectures" })).toHaveAttribute("aria-controls", panel.id);
    for (const [title, fragment] of architectureTargets) {
      expect(within(panel).getByRole("link", { name: titled(title) })).toHaveAttribute("href", `/reference-architectures#${fragment}`);
    }

    fireEvent.click(desktop.getByRole("button", { name: "Collapse architectures" }));
    expect(desktop.queryByRole("region", { name: "Architectures links" })).not.toBeInTheDocument();
  });

  it("shows guide descriptions in the desktop Guides list", () => {
    const desktop = renderHeader();
    fireEvent.click(desktop.getByRole("button", { name: "Expand guides" }));
    const panel = desktop.getByRole("region", { name: "Guides links" });
    for (const guide of GUIDE_NAV) expect(within(panel).getByText(guide.blurb)).toBeInTheDocument();
  });

  it("renders every dropdown like Guides: a title and a description per link", () => {
    const desktop = renderHeader();
    for (const item of SITE_NAV) {
      if (item.kind !== "group") continue;
      fireEvent.click(desktop.getByRole("button", { name: `Expand ${item.label.toLowerCase()}` }));
      const links = within(desktop.getByRole("region", { name: `${item.label} links` })).getAllByRole("link");
      const entries = links.map((a) => [...a.querySelectorAll(":scope > span")].map((s) => s.textContent));
      expect(entries, item.label).toEqual(item.links.map((l) => [l.title, l.description]));
    }
  });

  it("opens one dropdown at a time as the pointer moves across the bar", () => {
    const desktop = renderHeader();
    fireEvent.mouseEnter(desktop.getByRole("link", { name: "Technologies" }));
    expect(desktop.getByRole("region", { name: "Technologies links" })).toBeInTheDocument();

    fireEvent.mouseEnter(desktop.getByRole("link", { name: "Guides" }));
    expect(desktop.queryByRole("region", { name: "Technologies links" })).not.toBeInTheDocument();
    expect(desktop.getByRole("region", { name: "Guides links" })).toBeInTheDocument();

    const architectures = desktop.getByRole("link", { name: "Architectures" });
    fireEvent.mouseEnter(architectures);
    expect(desktop.queryByRole("region", { name: "Guides links" })).not.toBeInTheDocument();
    expect(desktop.getByRole("region", { name: "Architectures links" })).toBeInTheDocument();

    fireEvent.mouseLeave(architectures.parentElement!.parentElement!);
    expect(desktop.queryByRole("region", { name: "Architectures links" })).not.toBeInTheDocument();
  });

  it("supports ArrowDown to the links and Escape back to the disclosure", async () => {
    const desktop = renderHeader();
    const toggle = desktop.getByRole("button", { name: "Expand architectures" });
    fireEvent.keyDown(toggle, { key: "ArrowDown" });
    const firstLink = desktop.getByRole("link", { name: titled("Batch architectures") });
    await waitFor(() => expect(firstLink).toHaveFocus());

    fireEvent.keyDown(firstLink, { key: "Escape" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveFocus();
    expect(desktop.queryByRole("region", { name: "Architectures links" })).not.toBeInTheDocument();
  });

  it("closes when keyboard focus leaves the dropdown", () => {
    const desktop = renderHeader();
    fireEvent.click(desktop.getByRole("button", { name: "Expand architectures" }));
    fireEvent.blur(desktop.getByRole("link", { name: titled("Batch architectures") }), {
      relatedTarget: desktop.getByRole("link", { name: "Blog" }),
    });
    expect(desktop.queryByRole("region", { name: "Architectures links" })).not.toBeInTheDocument();
  });

  it("navigates to a section and closes even when already on the hub", () => {
    const desktop = renderHeader("/reference-architectures#group-batch");
    fireEvent.click(desktop.getByRole("button", { name: "Expand architectures" }));
    fireEvent.click(desktop.getByRole("link", { name: titled("Streaming architectures") }));
    expect(screen.getByLabelText("Current location")).toHaveTextContent("/reference-architectures#group-streaming");
    expect(desktop.queryByRole("region", { name: "Architectures links" })).not.toBeInTheDocument();
  });
});

describe("mobile navigation dropdowns", () => {
  it("adds a collapsed Architectures section with independent expand and hub controls", () => {
    renderHeader();
    const mobile = openMobileNav();
    expect(mobile.getByRole("link", { name: "Architectures" })).toHaveAttribute("href", "/reference-architectures");
    expect(mobile.queryByRole("region", { name: "Architectures links" })).not.toBeInTheDocument();

    fireEvent.click(mobile.getByRole("button", { name: "Expand architectures" }));
    const panel = mobile.getByRole("region", { name: "Architectures links" });
    expect(within(panel).getAllByRole("link")).toHaveLength(architectureTargets.length);
    fireEvent.click(mobile.getByRole("button", { name: "Collapse architectures" }));
    expect(mobile.queryByRole("region", { name: "Architectures links" })).not.toBeInTheDocument();
  });

  it("keeps only one mobile section expanded", () => {
    renderHeader();
    const mobile = openMobileNav();
    fireEvent.click(mobile.getByRole("button", { name: "Expand technologies" }));
    expect(mobile.getByRole("region", { name: "Technologies links" })).toBeInTheDocument();
    fireEvent.click(mobile.getByRole("button", { name: "Expand guides" }));
    expect(mobile.queryByRole("region", { name: "Technologies links" })).not.toBeInTheDocument();
    expect(mobile.getByRole("region", { name: "Guides links" })).toBeInTheDocument();
  });

  it("keeps a mobile section expanded when focus moves elsewhere in the menu", () => {
    renderHeader();
    const mobile = openMobileNav();
    fireEvent.click(mobile.getByRole("button", { name: "Expand architectures" }));
    fireEvent.blur(mobile.getByRole("button", { name: "Collapse architectures" }), { relatedTarget: null });
    expect(mobile.getByRole("region", { name: "Architectures links" })).toBeInTheDocument();
  });

  it("closes the whole mobile menu and restores scrolling after a section link", () => {
    renderHeader();
    const mobile = openMobileNav();
    expect(document.body.style.overflow).toBe("hidden");
    fireEvent.click(mobile.getByRole("button", { name: "Expand architectures" }));
    fireEvent.click(mobile.getByRole("link", { name: "By industry" }));
    expect(screen.getByLabelText("Current location")).toHaveTextContent("/reference-architectures#industries");
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute("aria-expanded", "false");
    expect(document.body.style.overflow).toBe("");
  });

  it("uses Escape first for the submenu, then for the whole menu", () => {
    renderHeader();
    const mobile = openMobileNav();
    const toggle = mobile.getByRole("button", { name: "Expand architectures" });
    fireEvent.click(toggle);
    fireEvent.keyDown(toggle, { key: "Escape" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveFocus();
    expect(screen.getByRole("button", { name: "Close menu" })).toHaveAttribute("aria-expanded", "true");
    fireEvent.keyDown(toggle, { key: "Escape" });
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveFocus();
    expect(document.body.style.overflow).toBe("");
  });

  it("does not reopen an expanded submenu when the main menu is reopened", () => {
    renderHeader();
    const mobile = openMobileNav();
    fireEvent.click(mobile.getByRole("button", { name: "Expand architectures" }));
    fireEvent.click(screen.getByRole("button", { name: "Close menu" }));
    openMobileNav();
    expect(mobile.getByRole("button", { name: "Expand architectures" })).toHaveAttribute("aria-expanded", "false");
  });
});
