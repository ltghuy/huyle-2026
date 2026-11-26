import { useId } from "react";
import type { PlantStage } from "@/learning/plant";
import { cn } from "@/lib/utils";

// The daily plant (feature 046): original art in a soft, shaded style (gradients, highlights
// and a ground shadow), one terracotta pot with seven looks. Colours come from the
// `.plant-art` palette in globals.css, so the dark theme gets its own shades. Gradient ids are
// made unique per drawing with `useId`, as one page can show several plants.

export const STAGE_NAMES: Record<PlantStage, string> = {
  empty: "chậu đất",
  seed: "hạt giống",
  sprout: "mầm non",
  young: "cây non",
  leafy: "cây nhiều lá",
  bud: "cây ra nụ",
  bloom: "hoa nở",
};

interface LeafSpec {
  /** Height on the stem (SVG y). */
  y: number;
  length: number;
  side: "left" | "right";
  /** Degrees above horizontal; a wilted plant takes 55 off. */
  lift: number;
}

interface StageSpec {
  /** Top of the stem (SVG y); null for no stem. */
  top: number | null;
  leaves: LeafSpec[];
}

const pair = (y: number, length: number, lift: number): LeafSpec[] => [
  { y, length, side: "left", lift },
  { y: y - 4, length, side: "right", lift },
];

// Few, broad leaves rather than many small ones (design pass, 2026-11-27).
const LEAFY: LeafSpec[] = [...pair(88, 23, 14), ...pair(68, 25, 30)];

const STAGES: Record<PlantStage, StageSpec> = {
  empty: { top: null, leaves: [] },
  seed: { top: null, leaves: [] },
  sprout: { top: 80, leaves: pair(84, 14, 40) },
  young: { top: 62, leaves: [...pair(86, 19, 18), { y: 68, length: 17, side: "right", lift: 36 }] },
  leafy: { top: 46, leaves: LEAFY },
  bud: { top: 44, leaves: LEAFY },
  bloom: { top: 44, leaves: LEAFY },
};

const WILT = 55;
/** Stages small enough that the goal outline doesn't cover the plant. */
const GHOST_STAGES = new Set<PlantStage>(["empty", "seed", "sprout"]);
const PETALS = [0, 72, 144, 216, 288];

type Ids = Record<"pot" | "rim" | "soil" | "leaf" | "stem" | "petal" | "heart" | "bud" | "seed", string>;

function Defs({ ids }: { ids: Ids }) {
  return (
    <defs>
      {/* Light from the upper left: lighter on the left of the pot, darker on the right. */}
      <linearGradient id={ids.pot} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="var(--plant-pot-light)" />
        <stop offset="0.45" stopColor="var(--plant-pot)" />
        <stop offset="1" stopColor="var(--plant-pot-dark)" />
      </linearGradient>
      <linearGradient id={ids.rim} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="var(--plant-pot-light)" />
        <stop offset="0.6" stopColor="var(--plant-pot)" />
        <stop offset="1" stopColor="var(--plant-pot-dark)" />
      </linearGradient>
      <radialGradient id={ids.soil} cx="0.45" cy="0.35" r="0.7">
        <stop offset="0" stopColor="var(--plant-soil-light)" />
        <stop offset="1" stopColor="var(--plant-soil)" />
      </radialGradient>
      <linearGradient id={ids.leaf} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="var(--plant-leaf-light)" />
        <stop offset="0.55" stopColor="var(--plant-leaf)" />
        <stop offset="1" stopColor="var(--plant-leaf-dark)" />
      </linearGradient>
      <linearGradient id={ids.stem} gradientUnits="userSpaceOnUse" x1="57" x2="64" y1="0" y2="0">
        <stop offset="0" stopColor="var(--plant-stem-light)" />
        <stop offset="1" stopColor="var(--plant-stem)" />
      </linearGradient>
      <radialGradient id={ids.petal} cx="0.5" cy="0.9" r="0.95">
        <stop offset="0" stopColor="var(--plant-petal-dark)" />
        <stop offset="0.35" stopColor="var(--plant-petal)" />
        <stop offset="1" stopColor="var(--plant-petal-light)" />
      </radialGradient>
      <radialGradient id={ids.heart} cx="0.4" cy="0.35" r="0.7">
        <stop offset="0" stopColor="var(--plant-heart)" />
        <stop offset="1" stopColor="var(--plant-heart-dark)" />
      </radialGradient>
      <radialGradient id={ids.bud} cx="0.35" cy="0.35" r="0.8">
        <stop offset="0" stopColor="var(--plant-petal-light)" />
        <stop offset="0.6" stopColor="var(--plant-petal)" />
        <stop offset="1" stopColor="var(--plant-petal-dark)" />
      </radialGradient>
      <radialGradient id={ids.seed} cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" stopColor="var(--plant-pot-light)" />
        <stop offset="1" stopColor="var(--plant-seed)" />
      </radialGradient>
    </defs>
  );
}

function Pot({ ids }: { ids: Ids }) {
  return (
    <g>
      <ellipse cx="60" cy="135" rx="31" ry="3.5" fill="var(--plant-shadow)" />
      {/* Body: tapered with rounded bottom corners. */}
      <path d="M33 105H87L81.5 130.5Q80.8 134 77 134H43Q39.2 134 38.5 130.5Z" fill={`url(#${ids.pot})`} />
      {/* The rim's shadow on the body, and a soft highlight down the lit side. */}
      <path d="M33 105H87L86.3 108.5H33.7Z" fill="var(--plant-pot-dark)" opacity="0.45" />
      <path d="M40 110Q41 122 43.5 130" fill="none" stroke="var(--plant-pot-light)" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
      <rect x="28" y="95" width="64" height="11" rx="5" fill={`url(#${ids.rim})`} />
      <path d="M32 97.5H70" stroke="var(--plant-pot-light)" strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
      <ellipse cx="60" cy="96.5" rx="27" ry="4" fill={`url(#${ids.soil})`} />
      <circle cx="50" cy="96" r="0.8" fill="var(--plant-soil-light)" />
      <circle cx="67" cy="97.4" r="0.7" fill="var(--plant-soil-light)" />
      <circle cx="74" cy="95.8" r="0.6" fill="var(--plant-soil-light)" />
    </g>
  );
}

function Leaf({ y, length: l, side, lift, wilted, ids }: LeafSpec & { wilted: boolean; ids: Ids }) {
  const up = wilted ? lift - WILT : lift;
  const angle = side === "right" ? -up : 180 + up;
  const x = wilted ? 60 + (100 - y) / 10 : 60;
  const w = l * 0.5;
  // Upper and lower halves meet on the vein; the lower half is in shade.
  const upper = `M0 0C${l * 0.2} ${-w} ${l * 0.75} ${-w * 0.95} ${l} 0Z`;
  const lower = `M0 0C${l * 0.25} ${w * 0.9} ${l * 0.75} ${w * 0.8} ${l} 0Z`;
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <path d={upper} fill={`url(#${ids.leaf})`} />
      <path d={lower} fill="var(--plant-leaf-dark)" />
      <path d={`M0.5 0Q${l / 2} ${-l * 0.04} ${l - 1} 0`} fill="none" stroke="var(--plant-vein)" strokeWidth="0.7" strokeLinecap="round" opacity="0.8" />
      <ellipse cx={l * 0.42} cy={-w * 0.45} rx={l * 0.16} ry={w * 0.16} fill="var(--plant-leaf-light)" opacity="0.55" />
    </g>
  );
}

function Flower({ x, y, ids }: { x: number; y: number; ids: Ids }) {
  return (
    <g transform={`translate(${x} ${y}) scale(1.35)`}>
      {PETALS.map((turn) => (
        <ellipse key={turn} cx="0" cy="-10" rx="8" ry="10.5" transform={`rotate(${turn})`} fill={`url(#${ids.petal})`} />
      ))}
      {PETALS.map((turn) => (
        <ellipse key={`in-${turn}`} cx="0" cy="-5" rx="3.5" ry="5" transform={`rotate(${turn + 36})`} fill="var(--plant-petal-dark)" opacity="0.35" />
      ))}
      <circle r="5" fill={`url(#${ids.heart})`} />
      <circle cx="-1.5" cy="-1.6" r="1.3" fill="var(--plant-heart)" opacity="0.9" />
      <circle cx="1.8" cy="1.2" r="0.6" fill="var(--plant-heart-dark)" />
      <circle cx="-1.2" cy="2" r="0.5" fill="var(--plant-heart-dark)" />
    </g>
  );
}

function Bud({ x, y, ids }: { x: number; y: number; ids: Ids }) {
  return (
    <g transform={`translate(${x} ${y}) scale(1.25)`}>
      <path d="M0-16C8-10 8-1 0 2C-8-1-8-10 0-16Z" fill={`url(#${ids.bud})`} />
      <path d="M-2-12C-3-8-3-3-1 0" fill="none" stroke="var(--plant-petal-light)" strokeWidth="1" strokeLinecap="round" opacity="0.8" />
      <path d="M0 3C-5 2-7-3-7-6C-4-3-2-2 0 0C2-2 4-3 7-6C7-3 5 2 0 3Z" fill="var(--plant-leaf)" />
    </g>
  );
}

// The grown plant's stem and flower as an outline, drawn behind younger stages: the goal.
function Ghost() {
  return (
    <g fill="none" stroke="var(--plant-stem)" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.35" aria-hidden>
      <path d="M60 97C58 72 60 52 60 44" />
      <g transform="translate(60 34) scale(1.35)">
        {PETALS.map((turn) => (
          <ellipse key={turn} cx="0" cy="-10" rx="8" ry="10.5" transform={`rotate(${turn})`} />
        ))}
      </g>
    </g>
  );
}

interface PlantArtProps {
  stage: PlantStage;
  wilted?: boolean;
  /** Spoken description, e.g. "Cây của bạn: mầm non, ngày 5/365". */
  label: string;
  className?: string;
  /** Draws the full-grown flower as a faint dashed outline behind a young plant (up to the sprout): the goal. */
  ghost?: boolean;
}

/** The plant at one stage. Size it with `className` (it keeps its 6:7 shape). */
export function PlantArt({ stage, wilted = false, label, className, ghost = false }: PlantArtProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const ids: Ids = {
    pot: `${uid}-pot`,
    rim: `${uid}-rim`,
    soil: `${uid}-soil`,
    leaf: `${uid}-leaf`,
    stem: `${uid}-stem`,
    petal: `${uid}-petal`,
    heart: `${uid}-heart`,
    bud: `${uid}-bud`,
    seed: `${uid}-seed`,
  };
  const spec = STAGES[stage];
  const top = spec.top === null ? null : wilted ? spec.top + 6 : spec.top;
  const tipX = wilted ? 68 : 60;
  return (
    <svg viewBox="0 0 120 140" role="img" aria-label={label} className={cn("plant-art", className)} data-wilted={wilted ? "" : undefined}>
      <Defs ids={ids} />
      {ghost && GHOST_STAGES.has(stage) ? <Ghost /> : null}
      <Pot ids={ids} />
      <g className="plant-body">
        {stage === "seed" ? (
          <g>
            <ellipse cx="60" cy="95" rx="4.5" ry="3.2" fill={`url(#${ids.seed})`} />
            <path d="M60 92.5Q61.5 90 63.5 89.5" fill="none" stroke="var(--plant-stem-light)" strokeWidth="1.2" strokeLinecap="round" />
          </g>
        ) : null}
        {top === null ? null : (
          <path d={`M60 97C58 ${(97 + top) / 2} ${tipX} ${top + 8} ${tipX} ${top}`} fill="none" stroke={`url(#${ids.stem})`} strokeWidth="4" strokeLinecap="round" />
        )}
        {spec.leaves.map((leaf, i) => (
          <Leaf key={i} {...leaf} wilted={wilted} ids={ids} />
        ))}
        {stage === "bud" && top !== null ? <Bud x={tipX} y={top} ids={ids} /> : null}
        {stage === "bloom" && top !== null ? <Flower x={tipX} y={top - 10} ids={ids} /> : null}
      </g>
    </svg>
  );
}
