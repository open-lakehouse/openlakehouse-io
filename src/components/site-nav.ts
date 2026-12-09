// The one navigation model for the site header. Desktop renders each group as
// a dropdown and mobile renders it as an expandable section, so both layouts
// always show the same items, in the same order, grouped the same way.
import {
  BookOpen,
  Bot,
  Boxes,
  Building2,
  CalendarClock,
  Cpu,
  LayoutDashboard,
  Layers,
  Network,
  Server,
  Shapes,
  ShieldCheck,
  Warehouse,
  Waves,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { GUIDE_NAV } from "@/content/agentic";

export type SiteNavLink = {
  title: string;
  href: string;
  icon: LucideIcon;
  /** One line under the title in the desktop dropdown; keep it short. */
  description: string;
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
  "/reference-architectures": Network,
};

export const SITE_NAV: SiteNavItem[] = [
  {
    kind: "group",
    id: "technologies",
    label: "Technologies",
    href: "/technologies",
    // Descriptions match the category taglines in the homepage Technologies section.
    links: [
      {
        title: "Compute Engines",
        href: "/technologies/compute-engines",
        icon: Cpu,
        description: "Distributed engines that read open tables from any storage.",
      },
      {
        title: "Catalogs",
        href: "/technologies/catalogs",
        icon: BookOpen,
        description: "Shared metadata, discovery, and access for every engine.",
      },
      {
        title: "Agentic",
        href: "/technologies/agentic",
        icon: Bot,
        description: "AI agents and ML lifecycles running on open, governed data.",
      },
      {
        title: "Lakehouse Table Formats",
        href: "/technologies/lakehouse-formats",
        icon: Layers,
        description: "ACID tables, time travel, and schema evolution on object storage.",
      },
      {
        title: "Orchestration",
        href: "/technologies/orchestration",
        icon: Workflow,
        description: "Schedules and coordinates pipelines across the stack.",
      },
      {
        title: "Open Governance",
        href: "/technologies/open-governance",
        icon: ShieldCheck,
        description: "Lineage and policy that travel with the data.",
      },
    ],
  },
  {
    kind: "group",
    id: "guides",
    label: "Guides",
    href: "/agentic-lakehouse",
    links: GUIDE_NAV.map((guide) => ({
      title: guide.label,
      href: guide.href,
      icon: GUIDE_ICONS[guide.href] ?? BookOpen,
      description: guide.blurb,
    })),
  },
  {
    kind: "group",
    id: "architectures",
    label: "Architectures",
    href: "/reference-architectures",
    // Condensed from the section intros on the reference architectures hub.
    links: [
      {
        title: "Batch architectures",
        href: "/reference-architectures#group-batch",
        icon: CalendarClock,
        description: "Files, extracts and change feeds turned into medallion tables on a schedule.",
      },
      {
        title: "Streaming architectures",
        href: "/reference-architectures#group-streaming",
        icon: Waves,
        description: "Events in, tables or decisions out, from minutes down to milliseconds.",
      },
      {
        title: "Platform architectures",
        href: "/reference-architectures#group-platform",
        icon: Server,
        description: "One catalog for every engine, governed agents, sharing and a local stack.",
      },
      {
        title: "More patterns",
        href: "/reference-architectures#group-more-patterns",
        icon: Shapes,
        description: "Governance, semantics, ML, serving and deployment patterns.",
      },
      {
        title: "Architecture board",
        href: "/reference-architectures#explorer",
        icon: LayoutDashboard,
        description: "Pick an architecture and industry, swap any box, then share or export it.",
      },
      {
        title: "By industry",
        href: "/reference-architectures#industries",
        icon: Building2,
        description: "How source systems, formats and use cases change by industry.",
      },
    ],
  },
  { kind: "link", label: "Blog", href: "/blog" },
  { kind: "link", label: "Podcast", href: "/podcast" },
  { kind: "link", label: "Learn", href: "/learn" },
  // The wiki is its own site on a subdomain; vercel.json redirects old /wiki links there.
  { kind: "link", label: "Wiki", href: "https://wiki.openlakehouse.io/wiki/Main_Page", fullPageLoad: true },
  { kind: "link", label: "Community", href: "/community" },
];
