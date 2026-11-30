import { cn } from "@/lib/utils";
import type { VehicleType } from "@/lib/types";

type VehicleIllustrationProps = { type: VehicleType } & React.ComponentProps<"svg">;

function Wheel({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} className="fill-card" />
      <circle cx={cx} cy={cy} r={r} />
      <circle cx={cx} cy={cy} r={r * 0.42} className="fill-current/15" />
    </g>
  );
}

function Car() {
  return (
    <>
      <path
        d="M20 88V62q0-8 7-10l17-4 20-19q4-3 10-3h76q8 0 14 5l22 17 26 5q10 2 10 11v24h-20a20 20 0 0 0-40 0H82a20 20 0 0 0-40 0Z"
        className="fill-current/10"
      />
      <path d="M52 48 68 33q2-3 6-3h38v18Z M118 30h30q6 0 10 4l16 14h-56Z" className="fill-current/15" />
      <path d="M114 52v30 M208 60h10 M22 70h6" />
      <Wheel cx={62} cy={88} r={15} />
      <Wheel cx={182} cy={88} r={15} />
    </>
  );
}

function Motorcycle() {
  return (
    <>
      <path d="M58 86 114 76 M112 84q-20 10-50 10 M186 86l-26-54 M150 24l12 8 8-2" />
      <path d="M34 80q4-22 30-22h10 M166 70q10-8 30-2" />
      <path d="M108 46q4-12 24-12 18 0 24 10-6 8-24 10h-20q-6-2-4-8Z" className="fill-current/15" />
      <path d="M70 50q10-6 36-4v8q-20 2-34 2Z" className="fill-current/10" />
      <rect x="112" y="58" width="36" height="22" rx="5" className="fill-current/10" />
      <circle cx="170" cy="44" r="6" className="fill-current/15" />
      <Wheel cx={58} cy={86} r={18} />
      <Wheel cx={186} cy={86} r={18} />
    </>
  );
}

function ScooterShape() {
  return (
    <>
      <path d="M36 78q0-26 28-30h44q10 0 10 10v18H86q-4-12-20-12t-20 14Z" className="fill-current/10" />
      <path d="M58 46q4-8 22-8h32q6 0 6 6v4H60Z" className="fill-current/15" />
      <path d="M118 76h32l10-42q2-6 8-6h4l-4 26q-2 12 8 18l-12 8h-14" className="fill-current/10" />
      <path d="M172 30v-6 M162 24h20 M164 84q6-10 26-8 M172 54l6 36" />
      <Wheel cx={62} cy={90} r={14} />
      <Wheel cx={178} cy={90} r={14} />
    </>
  );
}

const shapes: Record<VehicleType, () => React.JSX.Element> = {
  car: Car,
  motorcycle: Motorcycle,
  scooter: ScooterShape,
};

export function VehicleIllustration({ type, className, ...props }: VehicleIllustrationProps) {
  const Shape = shapes[type];

  return (
    <svg
      viewBox="0 0 240 112"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={cn("h-auto w-full", className)}
      {...props}
    >
      <path d="M10 106h220" className="opacity-25" />
      <Shape />
    </svg>
  );
}
