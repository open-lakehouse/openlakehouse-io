import { forwardRef, useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SiteNavGroup, SiteNavLink } from "./site-nav";

type SiteNavDropdownProps = {
  group: SiteNavGroup;
  open: boolean;
  mobile?: boolean;
  onOpen: () => void;
  onClose: () => void;
  onNavigate?: () => void;
};

const panelId = (group: SiteNavGroup, mobile: boolean) => `${mobile ? "mobile" : "desktop"}-${group.id}`;

/** Consecutive links that share a section, in nav order; links without one form a single unnamed section. */
const sectionsOf = (links: SiteNavLink[]) =>
  links.reduce<{ title?: string; links: SiteNavLink[] }[]>((sections, link) => {
    const last = sections[sections.length - 1];
    if (last && last.title === link.section) last.links.push(link);
    else sections.push({ title: link.section, links: [link] });
    return sections;
  }, []);

type NavDropdownLinkProps = { link: SiteNavLink; className: string; onClick: () => void; children: ReactNode };

const NavDropdownLink = forwardRef<HTMLAnchorElement, NavDropdownLinkProps>(({ link, className, onClick, children }, ref) =>
  link.external ? (
    <a ref={ref} href={link.href} target="_blank" rel="noopener noreferrer" onClick={onClick} className={className}>
      {children}
    </a>
  ) : (
    <Link ref={ref} to={link.href} onClick={onClick} className={className}>
      {children}
    </Link>
  ),
);
NavDropdownLink.displayName = "NavDropdownLink";

/**
 * A nav group: its label links to the group's page, and a separate chevron
 * button discloses the group's links. On desktop every group opens the same
 * popover under its label (title plus a one-line description per link), on
 * hover or click; on mobile it is an accordion section.
 */
export const SiteNavDropdown = ({ group, open, mobile = false, onOpen, onClose, onNavigate }: SiteNavDropdownProps) => {
  const toggleRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);
  const id = panelId(group, mobile);
  const sections = sectionsOf(group.links);
  const navigate = () => {
    onClose();
    onNavigate?.();
  };

  return (
    <div
      // Multi-column panels position against the whole bar (see SiteHeader) so they fit on narrow desktops.
      className={mobile ? undefined : cn("flex h-full items-center", sections.length > 1 ? "static" : "relative")}
      onMouseEnter={mobile ? undefined : onOpen}
      onMouseLeave={mobile ? undefined : (event) => {
        // A menu opened by click or keyboard stays open until focus leaves it.
        if (!event.currentTarget.contains(document.activeElement)) onClose();
      }}
      onBlur={mobile ? undefined : (event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          event.stopPropagation();
          onClose();
          toggleRef.current?.focus();
        }
        if (event.key === "ArrowDown" && event.target === toggleRef.current) {
          event.preventDefault();
          onOpen();
          requestAnimationFrame(() => firstLinkRef.current?.focus());
        }
      }}
    >
      <div className={cn("flex items-stretch rounded-md", mobile && "overflow-hidden")}>
        <Link
          to={group.href}
          onClick={navigate}
          className={mobile
            ? "flex-1 px-4 py-4 text-lg font-medium text-foreground/90 hover:text-foreground hover:bg-accent/50 transition-colors"
            : "pl-3 pr-1 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"}
        >
          {group.label}
        </Link>
        <button
          ref={toggleRef}
          id={`${id}-toggle`}
          type="button"
          aria-label={`${open ? "Collapse" : "Expand"} ${group.label.toLowerCase()}`}
          aria-expanded={open}
          aria-controls={id}
          onClick={open ? onClose : onOpen}
          className={cn(
            "inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            mobile ? "px-4" : "px-1.5",
          )}
        >
          <ChevronDown aria-hidden="true" className={cn(mobile ? "h-5 w-5" : "h-3.5 w-3.5", "transition-transform", open && "rotate-180")} />
        </button>
      </div>
      <div
        id={id}
        role="region"
        aria-label={`${group.label} links`}
        aria-hidden={!open}
        className={mobile
          ? cn(
            "grid transition-[grid-template-rows,opacity,visibility] duration-300 ease-out",
            open ? "grid-rows-[1fr] visible opacity-100" : "grid-rows-[0fr] invisible opacity-0",
          )
          : cn(
            "absolute top-full z-50 pt-2 transition-[opacity,visibility] duration-200",
            sections.length > 1 ? "right-0 w-max" : "left-1/2 w-80 -translate-x-1/2",
            open ? "visible opacity-100" : "invisible opacity-0 pointer-events-none",
          )}
      >
        <div
          className={mobile
            ? "min-h-0 overflow-hidden"
            : cn(sections.length > 1 && "flex gap-2 rounded-xl border border-border bg-popover p-2 shadow-2xl")}
        >
          {sections.map((section) => (
            <div key={section.title ?? "links"} className={!mobile && sections.length > 1 ? "w-56" : undefined}>
              {section.title && (
                <p
                  className={mobile
                    ? "px-7 pt-2 pb-1 text-xs font-medium uppercase tracking-widest text-muted-foreground"
                    : "px-3 pt-2 pb-1 text-xs font-medium uppercase tracking-widest text-muted-foreground"}
                >
                  {section.title}
                </p>
              )}
              <ul
                className={mobile
                  ? "pl-3 pr-1 pb-2 space-y-1"
                  : sections.length > 1 ? undefined : "rounded-xl border border-border bg-popover p-2 shadow-2xl"}
              >
                {section.links.map((link) => (
                  <li key={link.href}>
                    <NavDropdownLink
                      ref={link === group.links[0] ? firstLinkRef : undefined}
                      link={link}
                      onClick={navigate}
                      className={mobile
                        ? "flex items-center gap-2 px-3 py-2 text-sm font-semibold text-foreground/90 hover:text-foreground hover:bg-accent/40 rounded-md"
                        : "block rounded-lg px-3 py-2.5 hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"}
                    >
                      {mobile ? (
                        <>
                          <link.icon aria-hidden="true" className="h-4 w-4 shrink-0 text-primary" />
                          {link.title}
                        </>
                      ) : (
                        <>
                          <span className="text-sm font-semibold text-foreground">{link.title}</span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">{link.description}</span>
                        </>
                      )}
                    </NavDropdownLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
