export type SwipeDecision = "like" | "pass" | "super_like";

export type ProfileRow = {
  id: string;
  full_name: string;
  college_email: string;
  college_name: string;
  graduation_year: number;
  major: string;
  pronouns: string | null;
  bio: string;
  looking_for: string;
  avatar_url: string | null;
  photo_urls: string[];
  interests: string[];
  prompts: { question: string; answer: string }[];
  dealbreakers: string[];
  latitude: number | null;
  longitude: number | null;
  is_visible: boolean;
  is_paused: boolean;
  verification: "pending" | "verified" | "rejected";
  created_at: string;
  updated_at: string;
};

export type MatchRow = {
  id: string;
  user_one: string;
  user_two: string;
  status: string;
  matched_at: string;
  last_message_at: string | null;
};

export type MessageRow = {
  id: string;
  match_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  read_at: string | null;
};
