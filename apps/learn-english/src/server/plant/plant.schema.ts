// Request and response shapes of the plant routes (feature 046). No `server-only`: the
// browser's plant client shares these types and messages.
import { z } from "zod";
import { userIdSchema } from "@/server/social/social.schema";

export const PLANT_MESSAGES = {
  notFriends: "Bạn chỉ chăm được cây của bạn bè.",
  badDate: "Ngày trên máy bạn có vẻ chưa đúng. Bạn kiểm tra lại đồng hồ nhé.",
  unavailable: "Khu vườn đang tạm nghỉ, bạn thử lại sau nhé.",
} as const;

const localDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const tendBodySchema = z.object({ friendId: userIdSchema, date: localDate });
export const friendPlantQuerySchema = z.object({ id: userIdSchema, date: localDate });
/** What a device reports about its own plant with each progress upload. */
export const plantReportSchema = z.object({ days: z.number().int().min(0).max(100_000), lastDate: localDate.nullable() });

export type PlantReport = z.infer<typeof plantReportSchema>;
export type TendState = "tended" | "already";

export interface ReceivedResponse {
  /** One date per tending received, oldest first. */
  received: string[];
}

export interface FriendPlantResponse {
  /** The friend's own completed days, or null before they upload from a build with the plant. */
  days: number | null;
  lastDate: string | null;
  /** Tendings the friend has received from anyone. */
  received: number;
  /** The viewer already tended this friend on `date`. */
  tendedToday: boolean;
}
