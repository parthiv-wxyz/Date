export type SwipeDecision = "like" | "pass" | "super_like";
export type VerificationStatus = "pending" | "verified" | "rejected";

export type ProfilePrompt = {
  question: string;
  answer: string;
};

export type ProfileRow = {
  id: string;
  full_name: string;
  college_email: string;
  phone_number: string;
  college_name: string;
  graduation_year: number;
  major: string;
  pronouns: string | null;
  bio: string;
  looking_for: string;
  avatar_url: string | null;
  photo_urls: string[];
  interests: string[];
  prompts: ProfilePrompt[];
  dealbreakers: string[];
  latitude: number | null;
  longitude: number | null;
  is_visible: boolean;
  is_paused: boolean;
  verification: VerificationStatus;
  date_of_birth: string;
  created_at: string;
  updated_at: string;
};

export type ProfileInsert = {
  id: string;
  full_name: string;
  college_email: string;
  phone_number: string;
  college_name: string;
  graduation_year: number;
  major: string;
  pronouns?: string | null;
  bio?: string;
  looking_for?: string;
  avatar_url?: string | null;
  photo_urls?: string[];
  interests?: string[];
  prompts?: ProfilePrompt[];
  dealbreakers?: string[];
  latitude?: number | null;
  longitude?: number | null;
  is_visible?: boolean;
  is_paused?: boolean;
  verification?: VerificationStatus;
  date_of_birth?: string;
  created_at?: string;
  updated_at?: string;
};

export type SwipeRow = {
  id: string;
  swiper_id: string;
  swiped_id: string;
  decision: SwipeDecision;
  compatibility_score: number;
  created_at: string;
};

export type SwipeInsert = {
  id?: string;
  swiper_id: string;
  swiped_id: string;
  decision: SwipeDecision;
  compatibility_score?: number;
  created_at?: string;
};

export type MatchRow = {
  id: string;
  user_one: string;
  user_two: string;
  status: string;
  matched_at: string;
  last_message_at: string | null;
};

export type MatchInsert = {
  id?: string;
  user_one: string;
  user_two: string;
  status?: string;
  matched_at?: string;
  last_message_at?: string | null;
};

export type MessageRow = {
  id: string;
  match_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  read_at: string | null;
};

export type MessageInsert = {
  id?: string;
  match_id: string;
  sender_id: string;
  body: string;
  created_at?: string;
  read_at?: string | null;
};

export type ReportRow = {
  id: string;
  reporter_id: string;
  reported_id: string;
  reason: string;
  notes: string | null;
  created_at: string;
};

export type ReportInsert = {
  id?: string;
  reporter_id: string;
  reported_id: string;
  reason: string;
  notes?: string | null;
  created_at?: string;
};

type TableDefinition<Row, Insert, Update = Partial<Insert>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: TableDefinition<ProfileRow, ProfileInsert>;
      swipes: TableDefinition<SwipeRow, SwipeInsert>;
      matches: TableDefinition<MatchRow, MatchInsert>;
      messages: TableDefinition<MessageRow, MessageInsert>;
      reports: TableDefinition<ReportRow, ReportInsert>;
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: {
      swipe_decision: SwipeDecision;
      verification_status: VerificationStatus;
    };
    CompositeTypes: { [_ in never]: never };
  };
};
