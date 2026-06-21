import type { StudentProfile } from "./profileMapper";
import type { Match } from "../components/MatchesList";
import type { Message } from "../components/ChatView";

export const demoProfiles: StudentProfile[] = [
  {
    id: "maya",
    name: "Maya",
    age: 20,
    major: "Psychology",
    year: "Sophomore",
    college: "North Valley University",
    distance: "0.7 km away",
    photo:
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=1200&q=80",
    bio: "Library regular, concert volunteer, and serial chai recommender.",
    lookingFor: "Study dates, campus events, and something real if it clicks.",
    verified: true,
    interests: ["Psychology", "Live music", "Coffee walks", "Volunteering", "Poetry"],
    prompts: [
      { question: "Green flag I notice", answer: "You are kind to people when nobody is watching." },
      { question: "Best campus plan", answer: "Coffee, bookstore browsing, then the late show." }
    ]
  },
  {
    id: "isha",
    name: "Isha",
    age: 21,
    major: "Design",
    year: "Senior",
    college: "North Valley University",
    distance: "1.3 km away",
    photo:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1200&q=80",
    bio: "Designing club posters by day, hunting the city for ramen by night.",
    lookingFor: "Creative people, low-pressure first dates, good conversation.",
    verified: true,
    interests: ["Design", "Ramen", "Photography", "Indie music", "Museums"],
    prompts: [
      { question: "Two truths and a lie", answer: "I won a hackathon, hate fonts, and can make great tiramisu." },
      { question: "I geek out on", answer: "Tiny visual details in movie title sequences." }
    ]
  },
  {
    id: "naina",
    name: "Naina",
    age: 19,
    major: "Economics",
    year: "Freshman",
    college: "North Valley University",
    distance: "2.1 km away",
    photo:
      "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=1200&q=80",
    bio: "Debate society, morning runs, and always up for trying a new food truck.",
    lookingFor: "Someone curious, respectful, and fun to learn with.",
    verified: false,
    interests: ["Debate", "Running", "Food trucks", "Startups", "Public policy"],
    prompts: [
      { question: "A topic I can talk about forever", answer: "Why college festivals need better playlists." },
      { question: "First round is on me if", answer: "You know a better dosa spot than I do." }
    ]
  }
];

export const demoMatches: Match[] = [
  {
    id: "match-1",
    profile: demoProfiles[1]!,
    lastMessage: "Your poster wall idea sounds dangerously cool.",
    unread: 2
  }
];

export const demoMessages: Record<string, Message[]> = {
  "match-1": [
    { id: "m1", sender: "them", text: "Hey! I saw AI and indie music on your profile. Interesting combo." },
    { id: "m2", sender: "me", text: "It is mostly playlists while debugging. Very scientific." },
    { id: "m3", sender: "them", text: "Your poster wall idea sounds dangerously cool." }
  ]
};
