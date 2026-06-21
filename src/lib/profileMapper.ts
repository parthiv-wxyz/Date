import type { ProfileRow } from "../types";

export type StudentProfile = {
  id: string;
  name: string;
  age: number;
  major: string;
  year: string;
  college: string;
  distance: string;
  photo: string;
  bio: string;
  lookingFor: string;
  verified: boolean;
  interests: string[];
  prompts: { question: string; answer: string }[];
};

export function mapDbProfileToStudentProfile(profile: ProfileRow): StudentProfile {
  const today = new Date();
  const birthDate = new Date(profile.date_of_birth || "2000-01-01");
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  if (isNaN(age)) age = 22;

  return {
    id: profile.id,
    name: profile.full_name,
    age,
    major: profile.major, // Maps to Occupation/Workplace
    year: profile.college_name || "Graduate", // Maps to Education
    college: profile.college_name,
    distance: "1.0 km away",
    photo: profile.photo_urls[0] || profile.avatar_url || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=1200&q=80",
    bio: profile.bio || "No bio yet.",
    lookingFor: profile.looking_for || "Meaningful connections",
    verified: profile.verification === "verified",
    interests: profile.interests || [],
    prompts: profile.prompts || []
  };
}
