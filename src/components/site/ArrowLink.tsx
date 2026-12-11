import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** The site's standard text call to action: primary color, arrow that slides on hover. */
export const ArrowLink = ({
  to,
  children,
  className,
}: {
  to: string;
  children: ReactNode;
  className?: string;
}) => (
  <Link
    to={to}
    className={cn(
      "inline-flex items-center gap-1.5 text-sm font-medium text-primary transition-all hover:gap-2.5",
      className,
    )}
  >
    {children} <ArrowRight className="h-4 w-4" />
  </Link>
);
