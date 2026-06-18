import { supabase } from "./supabase";
import type { MatchRow, MessageRow, ProfileRow, SwipeDecision } from "../types";

function requireSupabase() {
  if (!supabase) {
    throw new Error("Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.");
  }

  return supabase;
}

export async function getSessionUserId() {
  const client = requireSupabase();
  const { data, error } = await client.auth.getUser();

  if (error) {
    throw error;
  }

  return data.user?.id ?? null;
}

export async function upsertProfile(profile: Partial<ProfileRow> & Pick<ProfileRow, "id" | "full_name" | "college_email" | "college_name" | "graduation_year" | "major">) {
  const client = requireSupabase();
  const { data, error } = await client.from("profiles").upsert(profile).select().single<ProfileRow>();

  if (error) {
    throw error;
  }

  return data;
}

export async function fetchDiscoverProfiles(currentUserId: string) {
  const client = requireSupabase();
  const { data, error } = await client
    .from("profiles")
    .select("*")
    .neq("id", currentUserId)
    .eq("is_visible", true)
    .eq("is_paused", false)
    .limit(25)
    .returns<ProfileRow[]>();

  if (error) {
    throw error;
  }

  return data;
}

export async function createSwipe(swipedId: string, decision: SwipeDecision, compatibilityScore: number) {
  const client = requireSupabase();
  const swiperId = await getSessionUserId();

  if (!swiperId) {
    throw new Error("You must be signed in to swipe.");
  }

  const { error } = await client.from("swipes").insert({
    swiper_id: swiperId,
    swiped_id: swipedId,
    decision,
    compatibility_score: compatibilityScore
  });

  if (error) {
    throw error;
  }
}

export async function fetchMatches() {
  const client = requireSupabase();
  const userId = await getSessionUserId();

  if (!userId) {
    return [];
  }

  const { data, error } = await client
    .from("matches")
    .select("*")
    .or(`user_one.eq.${userId},user_two.eq.${userId}`)
    .order("last_message_at", { ascending: false, nullsFirst: false })
    .returns<MatchRow[]>();

  if (error) {
    throw error;
  }

  return data;
}

export async function fetchMessages(matchId: string) {
  const client = requireSupabase();
  const { data, error } = await client
    .from("messages")
    .select("*")
    .eq("match_id", matchId)
    .order("created_at", { ascending: true })
    .returns<MessageRow[]>();

  if (error) {
    throw error;
  }

  return data;
}

export async function sendMessage(matchId: string, body: string) {
  const client = requireSupabase();
  const senderId = await getSessionUserId();

  if (!senderId) {
    throw new Error("You must be signed in to send messages.");
  }

  const { data, error } = await client
    .from("messages")
    .insert({ match_id: matchId, sender_id: senderId, body })
    .select()
    .single<MessageRow>();

  if (error) {
    throw error;
  }

  await client.from("matches").update({ last_message_at: data.created_at }).eq("id", matchId);

  return data;
}

export function subscribeToMessages(matchId: string, onMessage: (message: MessageRow) => void) {
  const client = requireSupabase();

  return client
    .channel(`messages:${matchId}`)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "messages", filter: `match_id=eq.${matchId}` },
      (payload) => onMessage(payload.new as MessageRow)
    )
    .subscribe();
}
