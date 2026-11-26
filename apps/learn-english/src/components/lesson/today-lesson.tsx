"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect } from "react";
import { BookOpenCheck, CheckCircle2, Circle, PartyPopper } from "lucide-react";
import { estimateMinutes } from "@/learning/lesson-plan";
import { buttonVariants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ContentError, EmptyState, ListSkeleton } from "@/components/shell/load-states";
import { levelsFor, useContentIndex } from "@/hooks/use-content-index";
import { useProfile } from "@/hooks/use-profile";
import { useStorageQuery } from "@/hooks/use-storage-query";
import { cn } from "@/lib/utils";
import { flattenLesson, getOrCreateTodayLesson, PART_LABELS } from "@/lib/session/today";
import { ExtraLessonCard } from "./extra-lesson-card";
import { FollowedSetCard } from "./followed-set-card";
import { StreakSummary } from "./streak-summary";
import { PlantPanel } from "@/components/plant/plant-panel";

const LESSON_STORES = ["lessons"] as const;

/** Home page body: today's lesson with its parts, progress and a start button (AC-014). */
export function TodayLesson() {
  const router = useRouter();
  const profile = useProfile();
  const ready = profile.status === "ready" ? profile.data : null;
  const content = useContentIndex(ready && ready.placement !== "pending" ? levelsFor(ready.level) : null);

  const pendingPlacement = ready?.placement === "pending";
  useEffect(() => {
    if (pendingPlacement) router.replace("/placement");
  }, [pendingPlacement, router]);

  const index = content.status === "ready" ? content.index : null;
  const version = content.status === "ready" ? content.version : 0;
  // Through the shared cache, so coming back to the home page shows the card at once.
  const loadLesson = useCallback(async () => {
    if (!ready || !index) return null;
    return getOrCreateTodayLesson({ profile: ready, index, contentVersion: version, now: Date.now() });
  }, [ready, index, version]);
  const today = useStorageQuery(["today-lesson", ready?.level, ready?.timeZone, ready?.vocabSet, index ? version : null], loadLesson, LESSON_STORES);
  const lesson = today.status === "ready" ? today.data : null;

  if (pendingPlacement) return null;
  if (content.status === "error") return <ContentError onRetry={content.retry} />;
  if (!ready || !index || !lesson) return <ListSkeleton rows={3} />;

  const { steps, positions, startAt } = flattenLesson(lesson, index);
  if (steps.length === 0) {
    return (
      <EmptyState icon={BookOpenCheck} title="Chưa có bài học cho trình độ này">
        <p className="text-sm text-muted-foreground">Nội dung đang được biên soạn. Bạn quay lại sau nhé.</p>
      </EmptyState>
    );
  }

  const done = Boolean(lesson.completedAt);
  const progress = done ? 100 : Math.round((startAt / steps.length) * 100);
  const partCounts = lesson.plan.map((part, partIndex) => ({
    kind: part.kind,
    total: positions.filter((position) => position.part === partIndex).length,
    finished: done || lesson.position.part > partIndex,
  }));

  return (
    <div className="grid gap-4 px-4 md:px-8">
      <StreakSummary timeZone={ready.timeZone} />
      {/* The lesson and the plant (feature 046) as two cards: 2/3 and 1/3 of the row when there is room,
          stacked otherwise. Sized by the row, not the screen, because the sidebar takes part of it. */}
      <div className="@container">
        <div className="grid gap-4 @3xl:grid-cols-3">
          <section className="rounded-xl border bg-card p-5 @3xl:col-span-2" data-tour="lesson-card" aria-labelledby="today-title">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="today-title" className="text-lg font-semibold">
                  {done ? "Bạn đã học xong hôm nay" : startAt > 0 ? "Học tiếp bài hôm nay" : "Bài hôm nay đã sẵn sàng"}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {done ? "Bạn có thể ôn tập, làm bài tập hoặc dùng điểm để học thêm." : `${steps.length} bước · khoảng ${estimateMinutes(lesson.plan.flatMap((part) => part.exercises))} phút`}
                </p>
              </div>
              {done ? <PartyPopper className="size-7 text-success" aria-hidden /> : null}
            </div>
            <Progress value={progress} className="mt-4" aria-label={`Đã làm ${progress}%`} />
            <ol className="mt-4 grid gap-2">
              {partCounts
                .filter((part) => part.total > 0)
                .map((part) => (
                  <li key={part.kind} className="flex items-center gap-3">
                    {part.finished ? <CheckCircle2 className="size-5 text-success" aria-label="Đã xong" /> : <Circle className="size-5 text-muted-foreground" aria-label="Chưa xong" />}
                    <span className="flex-1">{PART_LABELS[part.kind]}</span>
                    <span className="text-sm text-muted-foreground tabular-nums">{part.total}</span>
                  </li>
                ))}
            </ol>
            {done ? (
              <div className="mt-5 grid grid-cols-2 gap-3 sm:flex">
                <Link href="/review" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 sm:px-5")}>
                  Ôn tập thêm
                </Link>
                <Link href="/exercises" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 sm:px-5")}>
                  Làm bài tập
                </Link>
              </div>
            ) : (
              <Link href="/lesson" className={cn(buttonVariants({ size: "lg" }), "mt-5 h-11 w-full sm:w-auto sm:px-8")}>
                {startAt > 0 ? "Học tiếp" : "Bắt đầu"}
              </Link>
            )}
          </section>
          <PlantPanel timeZone={ready.timeZone} />
        </div>
      </div>
      {done ? <ExtraLessonCard profile={ready} index={index} contentVersion={version} /> : null}
      <FollowedSetCard vocabSet={ready.vocabSet} index={index} />
    </div>
  );
}
