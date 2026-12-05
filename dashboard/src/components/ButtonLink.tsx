import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";

const STYLES = {
  primary:
    "bg-accent-strong text-on-accent shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_10px_32px_-10px_rgb(255_106_38/0.75)] hover:bg-[#ff7d42]",
  secondary: "border border-line-strong bg-panel text-fg backdrop-blur-md hover:bg-panel-strong",
};

const SIZES = { md: "h-12 text-[15px]", sm: "h-10 text-sm" };

// Pill link. The primary variant ends in an arrow inside its own disc.
export default function ButtonLink({
  to,
  variant = "primary",
  size = "md",
  arrow = variant === "primary",
  children,
}: {
  to: string;
  variant?: keyof typeof STYLES;
  size?: keyof typeof SIZES;
  arrow?: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      to={to}
      className={`group inline-flex items-center justify-center gap-2.5 rounded-full font-medium tracking-[-0.01em] whitespace-nowrap transition-[background-color,transform] duration-200 ease-(--ease-out-soft) active:scale-[0.98] ${SIZES[size]} ${STYLES[variant]} ${arrow ? "pr-1.5 pl-5" : "px-5"}`}
    >
      {children}
      {arrow && (
        <span
          className={`grid place-items-center rounded-full bg-on-accent/15 transition-transform duration-200 ease-(--ease-out-soft) group-hover:translate-x-0.5 ${size === "md" ? "size-9" : "size-7"}`}
        >
          <ArrowRight className="size-4" strokeWidth={2} />
        </span>
      )}
    </Link>
  );
}
