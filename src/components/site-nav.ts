// The one navigation model for the site header. Desktop renders each group as
// a dropdown and mobile renders it as an expandable section, so both layouts
// always show the same items, in the same order, grouped the same way.
import {
  BookOpen,
  Bot,
  Boxes,
  Calendar,
  Camera,
  Clock,
  Github,
  GraduationCap,
  Layers,
  MessageCircle,
  Network,
  Table2,
  Users,
  Warehouse,
  Youtube,
  type LucideIcon,
} from "lucide-react";
import { GUIDE_NAV } from "@/content/agentic";

export type SiteNavLink = {
  title: string;
  href: string;
  icon: LucideIcon;
  /** One line under the title in the desktop dropdown; keep it short. */
  description: string;
  /** Column heading in the dropdown. Links with the same section must be adjacent. */
  section?: string;
  /** Another site: opens in a new tab with a plain link instead of the router. */
  external?: boolean;
};

export type SiteNavGroup = {
  kind: "group";
  id: string;
  label: string;
  /** Where the group's own label links to. */
  href: string;
  links: SiteNavLink[];
};

export type SiteNavItem =
  | SiteNavGroup
  | {
      kind: "link";
      label: string;
      href: string;
      /** Served outside the SPA (another site or a rewrite), so it needs a full page load. */
      fullPageLoad?: boolean;
    };

const GUIDE_ICONS: Record<string, LucideIcon> = {
  "/open-source-data-engineering": Boxes,
  "/agentic-data-engineering": Bot,
  "/agentic-lakehouse": Warehouse,
};

const LUMA_URL = "https://luma.com/openlakehouseai";

/** The call to action at the end of the bar, shown on every page. */
export const SITE_NAV_CTA = { label: "Join the community", href: "/community" };

export const SITE_NAV: SiteNavItem[] = [
  {
    kind: "group",
    id: "learn",
    label: "Learn",
    href: "/learn",
    links: [
      {
        section: "Courses",
        title: "Lakehouse Masterclass",
        href: "https://open-lakehouse.github.io/lakehouse-masterclass/",
        external: true,
        icon: GraduationCap,
        description: "Build a complete open lakehouse on your laptop, chapter by chapter.",
      },
      {
        section: "Courses",
        title: "Spark Masterclass",
        href: "/spark-masterclass",
        icon: BookOpen,
        description: "A runnable online book on Apache Spark 4.3.",
      },
      {
        section: "Courses",
        title: "Five-minute intros",
        href: "/learn/getting-started",
        icon: Clock,
        description: "The mental model for each core project before you go deeper.",
      },
      ...GUIDE_NAV.filter((guide) => guide.href in GUIDE_ICONS).map((guide) => ({
        section: "Guides",
        title: guide.label,
        href: guide.href,
        icon: GUIDE_ICONS[guide.href],
        description: guide.blurb,
      })),
      {
        section: "Explore",
        title: "Technologies",
        href: "/technologies",
        icon: Layers,
        description: "Engines, catalogs, table formats, orchestration and governance.",
      },
      {
        section: "Explore",
        title: "Reference architectures",
        href: "/reference-architectures",
        icon: Network,
        description: "Runnable open source blueprints for batch, streaming and AI.",
      },
      {
        section: "Explore",
        title: "Spark Matrix",
        href: "/spark-matrix",
        icon: Table2,
        description: "Spark features compared across managed Spark platforms.",
      },
    ],
  },
  { kind: "link", label: "Podcast", href: "/podcast" },
  { kind: "link", label: "Blog", href: "/blog" },
  {
    kind: "group",
    id: "community",
    label: "Community",
    href: "/community",
    links: [
      {
        section: "Meet up",
        title: "Upcoming events",
        href: LUMA_URL,
        external: true,
        icon: Calendar,
        description: "Meetups, workshops and livestreams on Luma.",
      },
      {
        section: "Meet up",
        title: "Past meetups",
        href: "/community",
        icon: Camera,
        description: "Photos and recaps from meetups around the world.",
      },
      {
        section: "Talk",
        title: "Slack",
        href: "https://delta-users.slack.com/",
        external: true,
        icon: MessageCircle,
        description: "Ask questions and compare notes with maintainers.",
      },
      {
        section: "Talk",
        title: "Reddit",
        href: "https://www.reddit.com/r/open_lakehouse/",
        external: true,
        icon: Users,
        description: "r/open_lakehouse discussions and links.",
      },
      {
        section: "Talk",
        title: "GitHub",
        href: "https://github.com/open-lakehouse",
        external: true,
        icon: Github,
        description: "Courses, demos and tools you can contribute to.",
      },
      {
        section: "People",
        title: "Contributors",
        href: "/authors",
        icon: Users,
        description: "The maintainers and practitioners who write for the site.",
      },
      {
        section: "People",
        title: "Community talks",
        href: "https://www.youtube.com/@OpenLakehouseAI",
        external: true,
        icon: Youtube,
        description: "Meetup and conference talks on YouTube.",
      },
    ],
  },
  // The wiki is its own site on a subdomain; vercel.json redirects old /wiki links there.
  { kind: "link", label: "Wiki", href: "https://wiki.openlakehouse.io/wiki/Main_Page", fullPageLoad: true },
];
