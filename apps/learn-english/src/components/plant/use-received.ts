"use client";

import { useQuery } from "@tanstack/react-query";
import { useAccount } from "@/hooks/use-account";
import { fetchReceived, PLANT_RECEIVED_KEY } from "@/lib/plant-client";

const NONE: string[] = [];

/**
 * Dates friends tended the learner's plant (feature 046, AC-015). The plant shows its own
 * growth without waiting for this; on failure it simply has no friend days.
 */
export function useReceivedDates(): string[] {
  const { status } = useAccount();
  // Unlike the app's default, refreshed when the learner comes back to the tab: a friend may
  // have tended the plant meanwhile.
  const query = useQuery({ queryKey: PLANT_RECEIVED_KEY, queryFn: fetchReceived, enabled: status === "signed-in", retry: false, refetchOnWindowFocus: true, staleTime: 60_000 });
  return query.data?.received ?? NONE;
}
