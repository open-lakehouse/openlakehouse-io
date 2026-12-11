import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { SiteHeader } from "@/components/SiteHeader";
import { ThemeProvider } from "@/components/ThemeProvider";
import { SITE_NAV, SITE_NAV_CTA, type SiteNavGroup } from "@/components/site-nav";
import { GUIDE_NAV } from "@/content/agentic";

const group = (id: string) =>
  SITE_NAV.find((item): item is SiteNavGroup => item.kind === "group" && item.id === id)!;
const learn = group("learn");
const community = group("community");
const ctaEntry = `${SITE_NAV_CTA.label} -> ${SITE_NAV_CTA.href}`;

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
  it("shows the same top-level items in the same order, then the call to action", () => {
    const desktop = renderHeader();
    const mobile = openMobileNav();
    const expected = [...SITE_NAV.map((item) => `${item.label} -> ${item.href}`), ctaEntry];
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

  it("puts every guide under Learn rather than at the top level", () => {
    renderHeader();
    const mobile = openMobileNav();
    const top = topLevel(mobile);
    for (const guide of GUIDE_NAV) expect(top).not.toContain(`${guide.label} -> ${guide.href}`);
    const learnLinks = groupLinks(mobile, "Learn").map((entry) => entry.split(" -> ")[1]);
    for (const guide of GUIDE_NAV) expect(learnLinks).toContain(guide.href);
  });

  it("keeps each section's links together so every section heading appears once", () => {
    for (const item of [learn, community]) {
      const order = item.links.map((l) => l.section);
      const headings = order.filter((section, i) => section !== order[i - 1]);
      expect(new Set(headings).size, item.label).toBe(headings.length);
    }
  });
});

describe("desktop navigation dropdowns", () => {
  it("keeps the Learn hub link and discloses its links under section headings", () => {
    const desktop = renderHeader();
    expect(desktop.getByRole("link", { name: "Learn" })).toHaveAttribute("href", "/learn");
    expect(desktop.queryByRole("region", { name: "Learn links" })).not.toBeInTheDocument();

    fireEvent.click(desktop.getByRole("button", { name: "Expand learn" }));
    const panel = desktop.getByRole("region", { name: "Learn links" });
    expect(desktop.getByRole("button", { name: "Collapse learn" })).toHaveAttribute("aria-controls", panel.id);
    for (const heading of ["Courses", "Guides", "Explore"]) expect(within(panel).getByText(heading)).toBeInTheDocument();

    fireEvent.click(desktop.getByRole("button", { name: "Collapse learn" }));
    expect(desktop.queryByRole("region", { name: "Learn links" })).not.toBeInTheDocument();
  });

  it("opens links to other sites in a new tab and keeps site links in the router", () => {
    const desktop = renderHeader();
    for (const item of [learn, community]) {
      fireEvent.click(desktop.getByRole("button", { name: `Expand ${item.label.toLowerCase()}` }));
      const panel = desktop.getByRole("region", { name: `${item.label} links` });
      for (const link of item.links) {
        const anchor = within(panel).getByRole("link", { name: titled(link.title) });
        if (link.external) {
          expect(anchor, link.title).toHaveAttribute("target", "_blank");
          expect(anchor, link.title).toHaveAttribute("rel", "noopener noreferrer");
        } else {
          expect(anchor, link.title).not.toHaveAttribute("target");
        }
      }
    }
  });

  it("shows guide descriptions in the desktop Learn list", () => {
    const desktop = renderHeader();
    fireEvent.click(desktop.getByRole("button", { name: "Expand learn" }));
    const panel = desktop.getByRole("region", { name: "Learn links" });
    for (const link of learn.links.filter((l) => l.section === "Guides")) {
      expect(within(panel).getByText(link.description)).toBeInTheDocument();
    }
  });

  it("renders every dropdown link as a title and a description", () => {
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
    fireEvent.mouseEnter(desktop.getByRole("link", { name: "Learn" }));
    expect(desktop.getByRole("region", { name: "Learn links" })).toBeInTheDocument();

    const communityLink = desktop.getByRole("link", { name: "Community" });
    fireEvent.mouseEnter(communityLink);
    expect(desktop.queryByRole("region", { name: "Learn links" })).not.toBeInTheDocument();
    expect(desktop.getByRole("region", { name: "Community links" })).toBeInTheDocument();

    fireEvent.mouseLeave(communityLink.parentElement!.parentElement!);
    expect(desktop.queryByRole("region", { name: "Community links" })).not.toBeInTheDocument();
  });

  it("supports ArrowDown to the links and Escape back to the disclosure", async () => {
    const desktop = renderHeader();
    const toggle = desktop.getByRole("button", { name: "Expand learn" });
    fireEvent.keyDown(toggle, { key: "ArrowDown" });
    const firstLink = desktop.getByRole("link", { name: titled(learn.links[0].title) });
    await waitFor(() => expect(firstLink).toHaveFocus());

    fireEvent.keyDown(firstLink, { key: "Escape" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveFocus();
    expect(desktop.queryByRole("region", { name: "Learn links" })).not.toBeInTheDocument();
  });

  it("closes when keyboard focus leaves the dropdown", () => {
    const desktop = renderHeader();
    fireEvent.click(desktop.getByRole("button", { name: "Expand learn" }));
    fireEvent.blur(desktop.getByRole("link", { name: titled("Spark Masterclass") }), {
      relatedTarget: desktop.getByRole("link", { name: "Blog" }),
    });
    expect(desktop.queryByRole("region", { name: "Learn links" })).not.toBeInTheDocument();
  });

  it("navigates and closes when a dropdown link is chosen from its hub", () => {
    const desktop = renderHeader("/learn");
    fireEvent.click(desktop.getByRole("button", { name: "Expand learn" }));
    fireEvent.click(desktop.getByRole("link", { name: titled("Spark Masterclass") }));
    expect(screen.getByLabelText("Current location")).toHaveTextContent("/spark-masterclass");
    expect(desktop.queryByRole("region", { name: "Learn links" })).not.toBeInTheDocument();
  });

  it("ends the bar with the call to action", () => {
    const desktop = renderHeader();
    expect(desktop.getByRole("link", { name: SITE_NAV_CTA.label })).toHaveAttribute("href", SITE_NAV_CTA.href);
  });
});

describe("mobile navigation dropdowns", () => {
  it("adds a collapsed Learn section with independent expand and hub controls", () => {
    renderHeader();
    const mobile = openMobileNav();
    expect(mobile.getByRole("link", { name: "Learn" })).toHaveAttribute("href", "/learn");
    expect(mobile.queryByRole("region", { name: "Learn links" })).not.toBeInTheDocument();

    fireEvent.click(mobile.getByRole("button", { name: "Expand learn" }));
    const panel = mobile.getByRole("region", { name: "Learn links" });
    expect(within(panel).getAllByRole("link")).toHaveLength(learn.links.length);
    fireEvent.click(mobile.getByRole("button", { name: "Collapse learn" }));
    expect(mobile.queryByRole("region", { name: "Learn links" })).not.toBeInTheDocument();
  });

  it("keeps only one mobile section expanded", () => {
    renderHeader();
    const mobile = openMobileNav();
    fireEvent.click(mobile.getByRole("button", { name: "Expand learn" }));
    expect(mobile.getByRole("region", { name: "Learn links" })).toBeInTheDocument();
    fireEvent.click(mobile.getByRole("button", { name: "Expand community" }));
    expect(mobile.queryByRole("region", { name: "Learn links" })).not.toBeInTheDocument();
    expect(mobile.getByRole("region", { name: "Community links" })).toBeInTheDocument();
  });

  it("keeps a mobile section expanded when focus moves elsewhere in the menu", () => {
    renderHeader();
    const mobile = openMobileNav();
    fireEvent.click(mobile.getByRole("button", { name: "Expand learn" }));
    fireEvent.blur(mobile.getByRole("button", { name: "Collapse learn" }), { relatedTarget: null });
    expect(mobile.getByRole("region", { name: "Learn links" })).toBeInTheDocument();
  });

  it("closes the whole mobile menu and restores scrolling after a section link", () => {
    renderHeader();
    const mobile = openMobileNav();
    expect(document.body.style.overflow).toBe("hidden");
    fireEvent.click(mobile.getByRole("button", { name: "Expand learn" }));
    fireEvent.click(mobile.getByRole("link", { name: "Spark Masterclass" }));
    expect(screen.getByLabelText("Current location")).toHaveTextContent("/spark-masterclass");
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute("aria-expanded", "false");
    expect(document.body.style.overflow).toBe("");
  });

  it("uses Escape first for the submenu, then for the whole menu", () => {
    renderHeader();
    const mobile = openMobileNav();
    const toggle = mobile.getByRole("button", { name: "Expand learn" });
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
    fireEvent.click(mobile.getByRole("button", { name: "Expand learn" }));
    fireEvent.click(screen.getByRole("button", { name: "Close menu" }));
    openMobileNav();
    expect(mobile.getByRole("button", { name: "Expand learn" })).toHaveAttribute("aria-expanded", "false");
  });

  it("closes the mobile menu from the call to action", () => {
    renderHeader("/blog");
    const mobile = openMobileNav();
    fireEvent.click(mobile.getByRole("link", { name: SITE_NAV_CTA.label }));
    expect(screen.getByLabelText("Current location")).toHaveTextContent(SITE_NAV_CTA.href);
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute("aria-expanded", "false");
  });
});
