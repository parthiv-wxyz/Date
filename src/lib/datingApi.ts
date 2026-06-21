import { supabase } from "./supabase";
import type { MessageRow, ProfileInsert, SwipeDecision } from "../types";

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

export async function upsertProfile(profile: ProfileInsert) {
  const client = requireSupabase();
  const { data, error } = await client.from("profiles").upsert(profile).select().single();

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
    .limit(25);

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
    compatibility_score: Math.max(0, Math.min(100, Math.round(compatibilityScore)))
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
    .order("last_message_at", { ascending: false, nullsFirst: false });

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
    .order("created_at", { ascending: true });

  if (error) {
    throw error;
  }

  return data;
}

export async function sendMessage(matchId: string, body: string) {
  const client = requireSupabase();
  const senderId = await getSessionUserId();
  const normalizedBody = body.trim();

  if (!senderId) {
    throw new Error("You must be signed in to send messages.");
  }

  if (!normalizedBody) {
    throw new Error("Messages cannot be empty.");
  }

  const { data, error } = await client
    .from("messages")
    .insert({ match_id: matchId, sender_id: senderId, body: normalizedBody })
    .select()
    .single();

  if (error) {
    throw error;
  }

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

export async function submitReport(reportedId: string, reason: string, notes: string) {
  const client = requireSupabase();
  const reporterId = await getSessionUserId();
  
  if (!reporterId) {
    throw new Error("You must be signed in to submit a report.");
  }

  const { error } = await client.from("reports").insert({
    reporter_id: reporterId,
    reported_id: reportedId,
    reason: reason.trim(),
    notes: notes.trim()
  });

  if (error) {
    throw error;
  }
}

export async function blockMatch(matchId: string) {
  const client = requireSupabase();
  
  const { error } = await client
    .from("matches")
    .update({ status: "blocked" })
    .eq("id", matchId);

  if (error) {
    throw error;
  }
}

export function subscribeToMatches(userId: string, onMatchChange: () => void) {
  const client = requireSupabase();

  return client
    .channel(`matches:${userId}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "matches" },
      () => onMatchChange()
    )
    .subscribe();
}

export async function checkCredentials(email: string, phoneNumber: string) {
  if (!supabase) {
    // Demo Mode validation fallback
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phoneNumber.trim().replace(/\D/g, "");

    // Mock an existing account for comparison:
    // Email: aarav@campus.edu, Phone: 9876543210
    const mockExistEmail = "aarav@campus.edu";
    const mockExistPhone = "9876543210";

    if (cleanEmail === mockExistEmail && cleanPhone !== mockExistPhone) {
      return {
        available: false,
        error: "Account already exists with this email using a different phone number."
      };
    }

    if (cleanPhone === mockExistPhone && cleanEmail !== mockExistEmail) {
      return {
        available: false,
        error: "Account already exists with this phone number using a different email."
      };
    }

    return { available: true };
  }

  const client = requireSupabase();
  const cleanEmail = email.trim().toLowerCase();
  const cleanPhone = phoneNumber.trim().replace(/\D/g, "");

  // Check email
  const { data: emailMatch, error: emailError } = await client
    .from("profiles")
    .select("phone_number")
    .eq("college_email", cleanEmail)
    .maybeSingle();

  if (emailError) throw emailError;

  if (emailMatch && emailMatch.phone_number.replace(/\D/g, "") !== cleanPhone) {
    return {
      available: false,
      error: "Account already exists with this email using a different phone number."
    };
  }

  // Check phone
  const { data: phoneMatch, error: phoneError } = await client
    .from("profiles")
    .select("college_email")
    .eq("phone_number", cleanPhone)
    .maybeSingle();

  if (phoneError) throw phoneError;

  if (phoneMatch && phoneMatch.college_email.toLowerCase() !== cleanEmail) {
    return {
      available: false,
      error: "Account already exists with this phone number using a different email."
    };
  }

  return { available: true };
}


