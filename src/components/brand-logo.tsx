import Link from "next/link";
import { cn } from "@/lib/utils";

export function BrandLogo({
  href = "/",
  size = "md",
  light = false,
  className,
}: {
  href?: string;
  size?: "sm" | "md" | "lg";
  light?: boolean;
  className?: string;
}) {
  const iconSize = size === "sm" ? 28 : size === "lg" ? 40 : 34;
  const textSize = size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-lg";

  const content = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect
          width="40"
          height="40"
          rx="10"
          fill={light ? "#ffffff" : "#0f2942"}
        />
        <path
          d="M20 9V31M9 20H31"
          stroke={light ? "#0f2942" : "#14b8a6"}
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <circle
          cx="20"
          cy="20"
          r="5"
          fill={light ? "#0d9488" : "#0f2942"}
          stroke={light ? "#ffffff" : "#5eead4"}
          strokeWidth="2.2"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-bold tracking-tight",
            textSize,
            light ? "text-white" : "text-navy-800"
          )}
        >
          Care<span className={light ? "text-teal-300" : "text-teal-600"}>Bridge</span>
        </span>
        {size !== "sm" && (
          <span
            className={cn(
              "text-[10px] font-medium tracking-wider uppercase mt-0.5",
              light ? "text-slate-300" : "text-slate-500"
            )}
          >
            Clinical Intake
          </span>
        )}
      </span>
    </span>
  );

  if (!href) return content;
  return (
    <Link href={href} className="inline-flex items-center focus-visible:rounded-lg">
      {content}
    </Link>
  );
}
