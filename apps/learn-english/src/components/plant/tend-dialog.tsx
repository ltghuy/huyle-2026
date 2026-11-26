"use client";

import { useCallback, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BLOOM_DAYS, friendPlantView, TEND_PRICE } from "@/learning/plant";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useProfile } from "@/hooks/use-profile";
import { useStorageQuery } from "@/hooks/use-storage-query";
import { fetchFriendPlant, friendPlantKey } from "@/lib/plant-client";
import { tendFriendPlant, tendOffer } from "@/lib/session/plant";
import type { Friend } from "@/server/social/social.schema";
import { PlantArt } from "./plant-art";
import { plantLabel } from "./plant-panel";

const OFFER_STORES = ["attendance", "extraLessons", "tends"] as const;

/** Why the confirm button is off, or null when the learner can tend (AC-012, AC-013). */
export function blockedReason(offer: { balance: number; tendedToday: boolean }, serverTendedToday: boolean): string | null {
  if (offer.tendedToday || serverTendedToday) return "Hôm nay bạn đã chăm cây này rồi. Mai quay lại nhé!";
  if (offer.balance < TEND_PRICE) return `Bạn cần thêm ${TEND_PRICE - Math.max(0, offer.balance)} điểm nữa để chăm cây.`;
  return null;
}

interface TendDialogProps {
  /** The friend whose plant to show; null keeps the dialog closed. */
  friend: Pick<Friend, "id" | "name"> | null;
  onClose: () => void;
}

/** "Chăm cây": a friend's plant, the price and the learner's points, then confirm (feature 046, AC-010 to AC-013). */
export function TendDialog({ friend, onClose }: TendDialogProps) {
  function handleOpenChange(open: boolean) {
    if (!open) onClose();
  }
  return (
    <Dialog open={friend !== null} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-sm">{friend ? <TendBody friend={friend} onClose={onClose} /> : null}</DialogContent>
    </Dialog>
  );
}

function TendBody({ friend, onClose }: { friend: Pick<Friend, "id" | "name">; onClose: () => void }) {
  const queryClient = useQueryClient();
  const profile = useProfile();
  const timeZone = profile.status === "ready" ? profile.data.timeZone : null;
  const [busy, setBusy] = useState(false);

  const loadOffer = useCallback(async () => (timeZone ? tendOffer(friend.id, timeZone, Date.now()) : null), [friend.id, timeZone]);
  const offerQuery = useStorageQuery(["tend-offer", friend.id, timeZone], loadOffer, OFFER_STORES);
  const offer = offerQuery.status === "ready" ? offerQuery.data : null;
  const plantQuery = useQuery({
    queryKey: friendPlantKey(friend.id, offer?.today ?? ""),
    queryFn: () => fetchFriendPlant(friend.id, offer!.today),
    enabled: offer !== null,
    retry: false,
  });
  const plant = plantQuery.data;
  const view = plant && offer ? friendPlantView(plant.days, plant.received, plant.lastDate, offer.today) : null;
  const blocked = offer && plant ? blockedReason(offer, plant.tendedToday) : null;

  async function handleTend() {
    if (!timeZone) return;
    setBusy(true);
    const outcome = await tendFriendPlant(friend.id, timeZone, Date.now());
    setBusy(false);
    if (outcome.status === "tended") toast.success(`Bạn đã chăm cây của ${friend.name}. Cây được thêm 1 ngày!`);
    else if (outcome.status === "already") toast.info("Hôm nay bạn đã chăm cây này rồi.");
    else if (outcome.status === "not-enough") toast.error(`Bạn cần ${TEND_PRICE} điểm để chăm cây.`);
    else if ("message" in outcome) toast.error(outcome.message);
    if (outcome.status === "tended" || outcome.status === "already") {
      void queryClient.invalidateQueries({ queryKey: ["plant", "friend", friend.id] });
      onClose();
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Cây của {friend.name}</DialogTitle>
        <DialogDescription>
          Dùng {TEND_PRICE} điểm để chăm cây, cây của bạn ấy được thêm 1 ngày. Mỗi ngày bạn chăm được một lần.
        </DialogDescription>
      </DialogHeader>
      <div className="grid justify-items-center gap-1 py-2 text-center">
        {view ? (
          <>
            <PlantArt stage={view.stage} wilted={view.wilted} label={plantLabel(`Cây của ${friend.name}`, view)} className="h-32 w-auto" />
            <p className="font-semibold tabular-nums">
              Ngày {view.day}/{BLOOM_DAYS}
            </p>
          </>
        ) : plantQuery.isError ? (
          <p className="py-8 text-sm text-muted-foreground">{plantQuery.error.message}</p>
        ) : (
          <Skeleton className="h-36 w-28" />
        )}
        {offer ? <p className="text-sm text-muted-foreground tabular-nums">Bạn đang có {Math.max(0, offer.balance)} điểm</p> : null}
        {blocked ? (
          <p className="text-sm font-medium" role="status">
            {blocked}
          </p>
        ) : null}
      </div>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" disabled={busy} />}>Để sau</DialogClose>
        <Button onClick={handleTend} disabled={busy || !view || blocked !== null}>
          Chăm cây · {TEND_PRICE} điểm
        </Button>
      </DialogFooter>
    </>
  );
}
