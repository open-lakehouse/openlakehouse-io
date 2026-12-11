import { useEffect, useRef, useState } from "react";
import logoUrl from "@/assets/bundled/olai-logo-white.png";
import { ThemeToggle } from "./ThemeToggle";
import { SearchButton } from "./search/SearchButton";
import { Link, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { SITE_NAV, SITE_NAV_CTA, type SiteNavItem } from "./site-nav";
import { SiteNavDropdown } from "./SiteNavDropdown";

const desktopLinkClass =
  "px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors";
const mobileLinkClass =
  "block w-full px-4 py-4 text-lg font-medium text-foreground/90 hover:text-foreground hover:bg-accent/50 rounded-md transition-colors";

const NavItemLink = ({ item, className, onNavigate }: {
  item: Extract<SiteNavItem, { kind: "link" }>;
  className: string;
  onNavigate?: () => void;
}) => item.fullPageLoad ? (
  <a href={item.href} className={className}>{item.label}</a>
) : (
  <Link to={item.href} className={className} onClick={onNavigate}>{item.label}</Link>
);

export const SiteHeader = () => {
  const { key: locationKey } = useLocation();
  const [open, setOpen] = useState(false);
  // At most one group is expanded per layout. Desktop and mobile track it
  // separately so resizing never carries an open dropdown across layouts.
  const [desktopMenu, setDesktopMenu] = useState<string | null>(null);
  const [mobileMenu, setMobileMenu] = useState<string | null>(null);
  const mobileToggleRef = useRef<HTMLButtonElement>(null);

  // Close on every navigation, including links to another section of this page.
  useEffect(() => {
    setOpen(false);
    setDesktopMenu(null);
    setMobileMenu(null);
  }, [locationKey]);

  // Lock body scroll when menu open
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const closeIf = (id: string) => (current: string | null) => (current === id ? null : current);
  const closeMobileNav = () => setOpen(false);

  return (
    <header
      className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/60 backdrop-blur-2xl backdrop-saturate-150 supports-[backdrop-filter]:bg-background/40"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          setMobileMenu(null);
          mobileToggleRef.current?.focus();
        }
      }}
    >
      <div className="container flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center group">
          <img
            src={logoUrl}
            alt="Open Lakehouse Guide Hub — open data and AI architecture on Delta Lake, Apache Iceberg, Unity Catalog, MLflow, and Apache Spark"
            className="h-8 md:h-9 w-auto transition-transform group-hover:scale-105 invert dark:invert-0"
          />
        </Link>

        {/* Desktop nav */}
        <nav aria-label="Main navigation" className="relative hidden md:flex h-full items-center gap-1">
          {SITE_NAV.map((item) => item.kind === "group" ? (
            <SiteNavDropdown
              key={item.id}
              group={item}
              open={desktopMenu === item.id}
              onOpen={() => setDesktopMenu(item.id)}
              onClose={() => setDesktopMenu(closeIf(item.id))}
            />
          ) : (
            <NavItemLink key={item.href} item={item} className={desktopLinkClass} />
          ))}
          <Link
            to={SITE_NAV_CTA.href}
            className="ml-2 hidden items-center whitespace-nowrap rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 lg:inline-flex"
          >
            {SITE_NAV_CTA.label}
          </Link>
          <SearchButton />
          <ThemeToggle />
        </nav>

        {/* Mobile controls */}
        <div className="flex md:hidden items-center gap-1">
          <SearchButton />
          <ThemeToggle />
          <button
            ref={mobileToggleRef}
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => {
              setOpen((value) => !value);
              setMobileMenu(null);
              setDesktopMenu(null);
            }}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-accent transition-colors"
          >
            <Menu
              className={cn(
                "absolute h-5 w-5 transition-all duration-300",
                open ? "opacity-0 rotate-90 scale-75" : "opacity-100 rotate-0 scale-100",
              )}
            />
            <X
              className={cn(
                "absolute h-5 w-5 transition-all duration-300",
                open ? "opacity-100 rotate-0 scale-100" : "opacity-0 -rotate-90 scale-75",
              )}
            />
          </button>
        </div>
      </div>

      {/* Mobile nav panel: overlays the page (like the desktop dropdowns) so
          opening or closing it never shifts content, which would throw off
          scrolling to a section link. */}
      <div
        id="mobile-nav"
        aria-hidden={!open}
        className={cn(
          "md:hidden absolute inset-x-0 top-full overflow-y-auto border-t border-border/40 bg-background/95 backdrop-blur-xl transition-[max-height,opacity,visibility] duration-300 ease-out",
          open ? "max-h-[calc(100dvh-4rem)] visible opacity-100 border-b" : "max-h-0 invisible opacity-0",
        )}
      >
        <nav aria-label="Mobile navigation" className="container flex flex-col gap-1 py-4">
          {SITE_NAV.map((item) => item.kind === "group" ? (
            <SiteNavDropdown
              key={item.id}
              group={item}
              open={mobileMenu === item.id}
              mobile
              onOpen={() => setMobileMenu(item.id)}
              onClose={() => setMobileMenu(closeIf(item.id))}
              onNavigate={closeMobileNav}
            />
          ) : (
            <NavItemLink key={item.href} item={item} className={mobileLinkClass} onNavigate={closeMobileNav} />
          ))}
          <Link
            to={SITE_NAV_CTA.href}
            onClick={closeMobileNav}
            className="mt-3 inline-flex items-center justify-center rounded-full bg-primary px-5 py-3 text-base font-semibold text-primary-foreground"
          >
            {SITE_NAV_CTA.label}
          </Link>
        </nav>
      </div>
    </header>
  );
};
