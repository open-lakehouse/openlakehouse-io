import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type SectionHeaderProps = {
  eyebrow: ReactNode;
  title: ReactNode;
  /** Must match the parent section's `aria-labelledby`. */
  titleId?: string;
  description?: ReactNode;
  /** Right-aligned "See all" style link; wraps below the copy on small screens. */
  action?: ReactNode;
  /** `inverse` is for sections painted with `bg-hero-gradient`. */
  tone?: "default" | "inverse";
  className?: string;
};

export const SectionHeader = ({
  eyebrow,
  title,
  titleId,
  description,
  action,
  tone = "default",
  className,
}: SectionHeaderProps) => {
  const inverse = tone === "inverse";
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-6", className)}>
      <div className="max-w-2xl">
        <p
          className={cn(
            "text-sm font-medium uppercase tracking-widest",
            // Green/800 in light: Green/600 is 3.1:1 on white, below AA for small text.
            inverse ? "text-green-300" : "text-green-800 dark:text-primary",
          )}
        >
          {eyebrow}
        </p>
        <h2
          id={titleId}
          className={cn(
            "mt-3 text-3xl font-semibold tracking-tight md:text-5xl",
            inverse && "text-white",
          )}
        >
          {title}
        </h2>
        {description && (
          <p
            className={cn(
              "mt-4 text-lg leading-relaxed",
              inverse ? "text-white/80" : "text-muted-foreground",
            )}
          >
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
};
