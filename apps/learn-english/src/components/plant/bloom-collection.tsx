"use client";

import { useCallback } from "react";
import { localDate } from "@/learning/attendance";
import { plantView } from "@/learning/plant";
import { useProfile } from "@/hooks/use-profile";
import { useStorageQuery } from "@/hooks/use-storage-query";
import { SectionHeading } from "@/components/shell/section-heading";
import { getAllAttendance } from "@/storage/attendance";
import { PlantArt } from "./plant-art";
import { useReceivedDates } from "./use-received";

const STORES = ["attendance"] as const;

/** "28/11/2027" from "2027-11-28". */
const fullDate = (date: string) => `${Number(date.slice(8, 10))}/${Number(date.slice(5, 7))}/${date.slice(0, 4)}`;

/**
 * "Vườn hoa": every flower the learner grew to 365 days, with the date it bloomed (feature 046,
 * AC-018, AC-019). The whole section stays out of the page until the first bloom.
 */
export function BloomCollection() {
  const profile = useProfile();
  const timeZone = profile.status === "ready" ? profile.data.timeZone : null;
  const received = useReceivedDates();
  const query = useCallback(async () => (timeZone ? { dates: (await getAllAttendance()).map((row) => row.date), today: localDate(Date.now(), timeZone) } : null), [timeZone]);
  const own = useStorageQuery(["plant-own", timeZone], query, STORES);
  const data = own.status === "ready" ? own.data : null;
  const blooms = data ? plantView({ ownDates: data.dates, receivedDates: received, today: data.today }).blooms : [];
  if (blooms.length === 0) return null;

  return (
    <section aria-labelledby="garden-heading" className="grid gap-4">
      <div className="px-4 md:px-8">
        <SectionHeading id="garden-heading" eyebrow="Vườn hoa" title="Những bông hoa bạn đã trồng" description="Mỗi bông hoa là 365 ngày chăm cây." />
      </div>
      <ul className="grid grid-cols-2 gap-3 px-4 sm:grid-cols-4 md:px-8 lg:grid-cols-6">
        {blooms.map((bloom, i) => (
          <li key={bloom.date + i} className="grid justify-items-center gap-1 rounded-xl border bg-card p-4 text-center">
            <PlantArt stage="bloom" label={`Bông hoa thứ ${i + 1}`} className="h-24 w-auto" />
            <p className="text-sm font-medium">Bông hoa thứ {i + 1}</p>
            <p className="text-xs text-muted-foreground tabular-nums">Nở ngày {fullDate(bloom.date)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
