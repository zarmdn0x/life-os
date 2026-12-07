import { useId } from "react";
import { cn } from "@/lib/utils";

interface SolaceMarkProps {
  size?: number;
  className?: string;
}

export function SolaceMark({ size = 28, className }: SolaceMarkProps) {
  const uid = useId().replace(/:/g, "");
  const clipId = `solace-squircle-${uid}`;
  const bgId = `solace-bg-${uid}`;
  const sheenId = `solace-sheen-${uid}`;
  const glowId = `solace-glow-${uid}`;
  const orbId = `solace-orb-${uid}`;
  const cradleId = `solace-cradle-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0 drop-shadow-[0_4px_10px_rgba(37,99,235,0.22)]", className)}
    >
      <defs>
        <clipPath id={clipId}>
          <rect x="2" y="2" width="60" height="60" rx="16" />
        </clipPath>
        <linearGradient
          id={bgId}
          x1="10"
          y1="4"
          x2="54"
          y2="60"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="46%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#0B152A" />
        </linearGradient>
        <linearGradient
          id={sheenId}
          x1="10"
          y1="4"
          x2="42"
          y2="38"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.42" />
          <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <radialGradient
          id={glowId}
          cx="32"
          cy="36"
          r="20"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.72" />
          <stop offset="42%" stopColor="#FBBF24" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
        <linearGradient
          id={orbId}
          x1="25"
          y1="16"
          x2="38"
          y2="33"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
          <stop offset="58%" stopColor="#E0F2FE" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#FDE68A" stopOpacity="0.62" />
        </linearGradient>
        <linearGradient
          id={cradleId}
          x1="32"
          y1="36"
          x2="32"
          y2="51"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
          <stop offset="52%" stopColor="#BAE6FD" stopOpacity="0.62" />
          <stop offset="100%" stopColor="#7DD3FC" stopOpacity="0.28" />
        </linearGradient>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${bgId})`} />
        <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${sheenId})`} />
        <circle cx="32" cy="36" r="20" fill={`url(#${glowId})`} />

        <circle
          cx="32"
          cy="24.5"
          r="9.5"
          fill={`url(#${orbId})`}
          stroke="#FFFFFF"
          strokeOpacity="0.78"
          strokeWidth="1"
        />
        <ellipse
          cx="29"
          cy="21"
          rx="3.4"
          ry="2"
          transform="rotate(-24 29 21)"
          fill="#FFFFFF"
          fillOpacity="0.55"
        />

        <path
          d="M 11 37.5 C 19 44.5 45 44.5 53 37.5 C 46 49.5 18 49.5 11 37.5 Z"
          fill={`url(#${cradleId})`}
          stroke="#FFFFFF"
          strokeOpacity="0.62"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
      </g>

      <rect
        x="2.5"
        y="2.5"
        width="59"
        height="59"
        rx="15.5"
        stroke="#FFFFFF"
        strokeOpacity="0.34"
        strokeWidth="1"
      />
    </svg>
  );
}

interface SolaceLogoProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
  wordmarkClassName?: string;
}

export function SolaceLogo({
  size = 28,
  showWordmark = true,
  className,
  wordmarkClassName,
}: SolaceLogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <SolaceMark size={size} />
      {showWordmark ? (
        <span
          className={cn(
            "text-[15px] font-semibold tracking-[-0.03em] leading-none text-[var(--text-primary)]",
            wordmarkClassName
          )}
        >
          Solace
        </span>
      ) : null}
    </span>
  );
}
