import type { FriendPlantResponse, ReceivedResponse, TendState } from "@/server/plant/plant.schema";
import { post, request } from "./social-client";

// Browser side of the plant routes (feature 046). Failures throw `SocialError` with a
// Vietnamese message, like the friends routes they sit next to.

/** The signed-in learner's received tendings, shared by the home card and the profile. */
export const PLANT_RECEIVED_KEY = ["plant", "received"] as const;

export const friendPlantKey = (friendId: string, date: string) => ["plant", "friend", friendId, date] as const;

export async function fetchReceived(): Promise<ReceivedResponse> {
  return (await request("/api/plant")).json() as Promise<ReceivedResponse>;
}

export async function fetchFriendPlant(friendId: string, date: string): Promise<FriendPlantResponse> {
  const query = new URLSearchParams({ id: friendId, date });
  return (await request(`/api/plant/friend?${query}`)).json() as Promise<FriendPlantResponse>;
}

export function postTend(friendId: string, date: string): Promise<{ state: TendState }> {
  return post("/api/plant/tend", { friendId, date });
}
