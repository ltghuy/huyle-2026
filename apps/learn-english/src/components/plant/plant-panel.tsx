"use client";

import { useCallback, useEffect, useState } from "react";
import { CloudRain, Heart } from "lucide-react";
import { localDate } from "@/learning/attendance";
import { BLOOM_DAYS, plantView, stageProgress, type PlantStage, type PlantView } from "@/learning/plant";
import { Progress } from "@/components/ui/progress";
import { useStorageQuery } from "@/hooks/use-storage-query";
import { cn } from "@/lib/utils";
import { getAllAttendance } from "@/storage/attendance";
import { PlantArt, STAGE_NAMES } from "./plant-art";
import { useReceivedDates } from "./use-received";

const STORES = ["attendance"] as const;
/** The plant's own card beside the lesson card, tinted green toward the ground (design pass, 2026-11-27). */
const TILE = "flex flex-col rounded-xl border bg-linear-to-b from-card to-success/10 p-5";

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Growth last shown on this device, so the grow animation plays once per new day (AC-005). */
export const PLANT_SEEN_KEY = "learn-english:plant-seen";

const NEXT_LABELS: Record<PlantStage, string> = {
  empty: "",
  seed: "gieo hạt",
  sprout: "nảy mầm",
  young: "thành cây non",
  leafy: "ra nhiều lá",
  bud: "ra nụ",
  bloom: "nở hoa",
};

/** One line on what comes next (AC-001). */
export function nextLine(view: Pick<PlantView, "day" | "next">): string {
  if (view.day === 0) return "Học xong bài hôm nay để gieo hạt đầu tiên.";
  if (!view.next) return "Hoa đã nở! Bài học tới sẽ gieo một hạt mới.";
  return `Còn ${view.next.inDays} ngày nữa là ${NEXT_LABELS[view.next.stage]}.`;
}

/** The spoken description of a plant, for the art's label. */
export function plantLabel(owner: string, view: Pick<PlantView, "stage" | "day" | "wilted">): string {
  return `${owner}: ${STAGE_NAMES[view.stage]}${view.wilted ? ", đang héo" : ""}, ngày ${view.day}/${BLOOM_DAYS}`;
}

function readSeen(): number {
  try {
    const stored = Number(localStorage.getItem(PLANT_SEEN_KEY));
    return Number.isFinite(stored) ? stored : 0;
  } catch {
    return Number.POSITIVE_INFINITY; // storage blocked: never animate rather than every time
  }
}

function writeSeen(growth: number) {
  try {
    localStorage.setItem(PLANT_SEEN_KEY, String(growth));
  } catch {
    // Blocked storage: the animation just doesn't replay.
  }
}

/** The learner's plant beside today's lesson (feature 046, AC-001 to AC-007, AC-015, AC-017). */
export function PlantPanel({ timeZone, className }: { timeZone: string; className?: string }) {
  const received = useReceivedDates();
  const query = useCallback(async () => ({ dates: (await getAllAttendance()).map((row) => row.date), today: localDate(Date.now(), timeZone) }), [timeZone]);
  const own = useStorageQuery(["plant-own", timeZone], query, STORES);
  // What this device showed last, read once per visit: a bigger growth now means a new day.
  const [seen] = useState(readSeen);

  const view = own.status === "ready" ? plantView({ ownDates: own.data.dates, receivedDates: received, today: own.data.today }) : null;
  const growth = view?.growth ?? null;
  useEffect(() => {
    if (growth !== null) writeSeen(growth);
  }, [growth]);

  if (!view) return <div className={cn(TILE, "min-h-72", className)} aria-hidden />;
  const grew = view.growth > seen;
  const celebrate = grew && view.stage === "bloom";
  const toNext = Math.round(stageProgress(view.day) * 100);

  return (
    <section className={cn(TILE, view.wilted && "to-muted", className)} aria-labelledby="plant-title" data-tour="plant">
      <div className="flex items-center justify-between gap-2">
        <h3 id="plant-title" className="text-lg font-semibold">
          Cây của bạn
        </h3>
        <span className="rounded-full bg-background/80 px-2 py-0.5 text-xs font-medium text-muted-foreground ring-1 ring-border">{capitalize(STAGE_NAMES[view.stage])}</span>
      </div>
      <div className="relative mx-auto my-3 flex flex-1 items-center">
        {celebrate ? <span className="plant-burst absolute inset-0 rounded-full bg-[radial-gradient(circle,var(--plant-petal)_0%,transparent_65%)]" aria-hidden /> : null}
        {/* A wrapper is animated, not the SVG itself. */}
        <div key={view.growth} className={grew ? "plant-grow" : undefined}>
          <PlantArt stage={view.stage} wilted={view.wilted} label={plantLabel("Cây của bạn", view)} className="h-36 w-auto" ghost />
        </div>
      </div>
      <div className="grid justify-items-center gap-1.5 text-center">
        <p className="text-lg leading-tight font-semibold tabular-nums">
          Ngày {view.day}
          <span className="text-sm font-normal text-muted-foreground">/{BLOOM_DAYS}</span>
        </p>
        <Progress value={toNext} className="w-full max-w-48" aria-label={view.next ? `Tiến tới bước tiếp theo: ${toNext}%` : "Cây đã nở hoa"} />
        {view.wilted ? (
          <p className="flex items-start justify-center gap-1.5 text-sm text-foreground/80">
            <CloudRain className="mt-0.5 size-4 shrink-0" aria-hidden />
            Cây đang héo. Học bài hôm nay để cây tươi lại nhé.
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">{nextLine(view)}</p>
        )}
        {view.friendDays > 0 ? (
          <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Heart className="size-3.5 fill-current text-destructive" aria-hidden />
            {view.friendDays} ngày nhờ bạn bè chăm
          </p>
        ) : null}
        {celebrate ? (
          <p className="text-sm font-medium" role="status">
            Chúc mừng! Bạn đã chăm cây tròn {BLOOM_DAYS} ngày.
          </p>
        ) : null}
      </div>
    </section>
  );
}
