import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

import { hasSupabaseConfig, startSupabaseAuthLifecycle, supabase } from "./src/lib/supabase";

type StudentProfile = {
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

type Match = {
  id: string;
  profile: StudentProfile;
  lastMessage: string;
  unread: number;
};

type Message = {
  id: string;
  sender: "me" | "them";
  text: string;
};

const currentStudent = {
  name: "Aarav Mehta",
  email: "aarav@campus.edu",
  college: "North Valley University",
  major: "Computer Science",
  year: "Junior",
  interests: ["Startups", "Indie music", "Badminton", "AI", "Coffee walks"]
};

const profiles: StudentProfile[] = [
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

const initialMatches: Match[] = [
  {
    id: "match-1",
    profile: profiles[1]!,
    lastMessage: "Your poster wall idea sounds dangerously cool.",
    unread: 2
  }
];

const starterMessages: Record<string, Message[]> = {
  "match-1": [
    { id: "m1", sender: "them", text: "Hey! I saw AI and indie music on your profile. Interesting combo." },
    { id: "m2", sender: "me", text: "It is mostly playlists while debugging. Very scientific." },
    { id: "m3", sender: "them", text: "Your poster wall idea sounds dangerously cool." }
  ]
};

const palette = {
  ink: "#101820",
  muted: "#6c7680",
  paper: "#fbfaf7",
  line: "#e4e2dc",
  coral: "#ff6f61",
  teal: "#087e8b",
  gold: "#f6bd60",
  mint: "#d8f3dc"
};

export default function App() {
  return (
    <SafeAreaProvider>
      <CampusSparkApp />
    </SafeAreaProvider>
  );
}

function CampusSparkApp() {
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [isSendingLink, setIsSendingLink] = useState(false);
  const [email, setEmail] = useState(currentStudent.email);
  const [activeTab, setActiveTab] = useState<"discover" | "matches" | "profile">("discover");
  const [index, setIndex] = useState(0);
  const [matches, setMatches] = useState(initialMatches);
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [messages, setMessages] = useState(starterMessages);
  const [composer, setComposer] = useState("");

  const activeProfile = profiles[index % profiles.length] ?? profiles[0]!;
  const selectedMatch = matches.find((match) => match.id === selectedMatchId) ?? null;

  const compatibility = useMemo(() => {
    return getCompatibility(currentStudent.interests, activeProfile.interests);
  }, [activeProfile]);

  useEffect(() => startSupabaseAuthLifecycle(), []);

  async function handleLogin() {
    if (!email.includes(".edu") && !email.includes("campus")) {
      Alert.alert("Use your college email", "Campus Spark is designed for verified student communities.");
      return;
    }

    setIsSendingLink(true);

    try {
      if (supabase) {
        const { error } = await supabase.auth.signInWithOtp({ email });

        if (error) {
          throw error;
        }
      }

      setIsSignedIn(true);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to start the login flow.";
      Alert.alert("Login failed", message);
    } finally {
      setIsSendingLink(false);
    }
  }

  function handleDecision(decision: "pass" | "like" | "super_like") {
    if (decision !== "pass" && activeProfile.id === "maya") {
      const newMatch: Match = {
        id: `match-${Date.now()}`,
        profile: activeProfile,
        lastMessage: "You matched! Start with a profile-specific opener.",
        unread: 0
      };
      setMatches((existing) =>
        existing.some((match) => match.profile.id === activeProfile.id) ? existing : [newMatch, ...existing]
      );
      Alert.alert("It's a match", `You and ${activeProfile.name} liked each other. Chat is now unlocked.`);
    }

    setIndex((value) => value + 1);
  }

  function sendMessage() {
    if (!selectedMatch || !composer.trim()) {
      return;
    }

    const nextMessage = {
      id: `msg-${Date.now()}`,
      sender: "me" as const,
      text: composer.trim()
    };

    setMessages((current) => ({
      ...current,
      [selectedMatch.id]: [...(current[selectedMatch.id] ?? []), nextMessage]
    }));
    setComposer("");
  }

  if (!isSignedIn) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar style="dark" />
        <ScrollView contentContainerStyle={styles.authScreen}>
          <View style={styles.brandMark}>
            <Ionicons name="sparkles" size={30} color={palette.paper} />
          </View>
          <Text style={styles.logo}>Campus Spark</Text>
          <Text style={styles.authTitle}>Meet students who fit your campus life.</Text>
          <Text style={styles.authCopy}>
            Verified college profiles, interest-first matching, mutual likes before chat, safety reporting,
            and conversation prompts built for real student communities.
          </Text>

          <View style={styles.authPanel}>
            <Text style={styles.label}>College email</Text>
            <TextInput
              autoCapitalize="none"
              keyboardType="email-address"
              onChangeText={setEmail}
              placeholder="name@college.edu"
              style={styles.input}
              value={email}
            />
            <Pressable
              disabled={isSendingLink}
              onPress={handleLogin}
              style={[styles.primaryButton, isSendingLink && styles.buttonDisabled]}
            >
              <Ionicons name="mail-open" size={20} color={palette.paper} />
              <Text style={styles.primaryButtonText}>
                {isSendingLink ? "Sending login link" : "Send secure login link"}
              </Text>
            </Pressable>
            <Text style={styles.finePrint}>
              {hasSupabaseConfig
                ? "Supabase auth is configured. OTP login will be sent."
                : "Demo mode is active. Add Supabase env values to enable real OTP auth."}
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <View style={styles.shell}>
        <View style={styles.topBar}>
          <View>
            <Text style={styles.logoSmall}>Campus Spark</Text>
            <Text style={styles.subtle}>{currentStudent.college}</Text>
          </View>
          <Pressable style={styles.iconButton}>
            <Ionicons name="shield-checkmark" size={22} color={palette.teal} />
          </Pressable>
        </View>

        {activeTab === "discover" && activeProfile ? (
          <DiscoverCard
            compatibility={compatibility}
            onDecision={handleDecision}
            profile={activeProfile}
          />
        ) : null}

        {activeTab === "matches" && !selectedMatch ? (
          <MatchesList matches={matches} onOpen={setSelectedMatchId} />
        ) : null}

        {activeTab === "matches" && selectedMatch ? (
          <ChatView
            composer={composer}
            match={selectedMatch}
            messages={messages[selectedMatch.id] ?? []}
            onBack={() => setSelectedMatchId(null)}
            onChangeComposer={setComposer}
            onSend={sendMessage}
          />
        ) : null}

        {activeTab === "profile" ? <ProfileEditor /> : null}

        <View style={styles.tabBar}>
          <TabButton
            active={activeTab === "discover"}
            icon="flame"
            label="Discover"
            onPress={() => {
              setSelectedMatchId(null);
              setActiveTab("discover");
            }}
          />
          <TabButton
            active={activeTab === "matches"}
            icon="chatbubbles"
            label="Matches"
            onPress={() => setActiveTab("matches")}
          />
          <TabButton
            active={activeTab === "profile"}
            icon="person-circle"
            label="Profile"
            onPress={() => {
              setSelectedMatchId(null);
              setActiveTab("profile");
            }}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

function DiscoverCard({
  compatibility,
  onDecision,
  profile
}: {
  compatibility: { score: number; shared: string[] };
  onDecision: (decision: "pass" | "like" | "super_like") => void;
  profile: StudentProfile;
}) {
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.discover}>
      <ImageBackground source={{ uri: profile.photo }} imageStyle={styles.photoRadius} style={styles.heroPhoto}>
        <LinearGradient colors={["transparent", "rgba(16,24,32,0.88)"]} style={styles.photoOverlay}>
          <View style={styles.badgeRow}>
            <View style={styles.scoreBadge}>
              <Ionicons name="sparkles" size={16} color={palette.ink} />
              <Text style={styles.scoreText}>{compatibility.score}% compatible</Text>
            </View>
            {profile.verified ? (
              <View style={styles.verifiedBadge}>
                <Ionicons name="checkmark-circle" size={15} color={palette.paper} />
                <Text style={styles.verifiedText}>Verified</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.profileName}>
            {profile.name}, {profile.age}
          </Text>
          <Text style={styles.profileMeta}>
            {profile.major} • {profile.year} • {profile.distance}
          </Text>
        </LinearGradient>
      </ImageBackground>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About</Text>
        <Text style={styles.body}>{profile.bio}</Text>
        <Text style={styles.lookingFor}>{profile.lookingFor}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Shared Signals</Text>
        <View style={styles.chips}>
          {profile.interests.map((interest) => (
            <View
              key={interest}
              style={[styles.chip, compatibility.shared.includes(interest) && styles.chipStrong]}
            >
              <Text style={[styles.chipText, compatibility.shared.includes(interest) && styles.chipTextStrong]}>
                {interest}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {profile.prompts.map((prompt) => (
        <View key={prompt.question} style={styles.prompt}>
          <Text style={styles.promptQuestion}>{prompt.question}</Text>
          <Text style={styles.promptAnswer}>{prompt.answer}</Text>
        </View>
      ))}

      <View style={styles.actionRow}>
        <Pressable onPress={() => onDecision("pass")} style={[styles.roundAction, styles.passAction]}>
          <Ionicons name="close" size={30} color={palette.ink} />
        </Pressable>
        <Pressable onPress={() => onDecision("super_like")} style={[styles.roundAction, styles.starAction]}>
          <Ionicons name="star" size={26} color={palette.ink} />
        </Pressable>
        <Pressable onPress={() => onDecision("like")} style={[styles.roundAction, styles.likeAction]}>
          <Ionicons name="heart" size={30} color={palette.paper} />
        </Pressable>
      </View>
    </ScrollView>
  );
}

function MatchesList({ matches, onOpen }: { matches: Match[]; onOpen: (id: string) => void }) {
  return (
    <ScrollView contentContainerStyle={styles.listScreen}>
      <Text style={styles.screenTitle}>Matches</Text>
      <Text style={styles.subtle}>Chat unlocks only after a mutual like.</Text>
      {matches.map((match) => (
        <Pressable key={match.id} onPress={() => onOpen(match.id)} style={styles.matchRow}>
          <ImageBackground source={{ uri: match.profile.photo }} imageStyle={styles.avatar} style={styles.avatar} />
          <View style={styles.matchText}>
            <Text style={styles.matchName}>{match.profile.name}</Text>
            <Text numberOfLines={1} style={styles.subtle}>
              {match.lastMessage}
            </Text>
          </View>
          {match.unread > 0 ? (
            <View style={styles.unread}>
              <Text style={styles.unreadText}>{match.unread}</Text>
            </View>
          ) : (
            <Ionicons name="chevron-forward" size={20} color={palette.muted} />
          )}
        </Pressable>
      ))}
    </ScrollView>
  );
}

function ChatView({
  composer,
  match,
  messages,
  onBack,
  onChangeComposer,
  onSend
}: {
  composer: string;
  match: Match;
  messages: Message[];
  onBack: () => void;
  onChangeComposer: (value: string) => void;
  onSend: () => void;
}) {
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={88}
      style={styles.chatScreen}
    >
      <View style={styles.chatHeader}>
        <Pressable onPress={onBack} style={styles.iconButton}>
          <Ionicons name="arrow-back" size={22} color={palette.ink} />
        </Pressable>
        <View>
          <Text style={styles.matchName}>{match.profile.name}</Text>
          <Text style={styles.subtle}>Matched through shared interests</Text>
        </View>
      </View>

      <View style={styles.conversationTip}>
        <Ionicons name="bulb" size={18} color={palette.teal} />
        <Text style={styles.tipText}>
          Ask about {match.profile.interests[0]} or reply to: "{match.profile.prompts[0]?.answer}"
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.messages}>
        {messages.map((message) => (
          <View
            key={message.id}
            style={[styles.messageBubble, message.sender === "me" ? styles.myMessage : styles.theirMessage]}
          >
            <Text style={[styles.messageText, message.sender === "me" && styles.myMessageText]}>
              {message.text}
            </Text>
          </View>
        ))}
      </ScrollView>

      <View style={styles.composer}>
        <TextInput
          onChangeText={onChangeComposer}
          placeholder="Write a thoughtful opener"
          style={styles.composerInput}
          value={composer}
        />
        <Pressable onPress={onSend} style={styles.sendButton}>
          <Ionicons name="send" size={20} color={palette.paper} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function ProfileEditor() {
  return (
    <ScrollView contentContainerStyle={styles.profileScreen}>
      <Text style={styles.screenTitle}>Your Profile</Text>
      <Text style={styles.subtle}>Keep it authentic. Better detail means better matches.</Text>

      <View style={styles.profilePanel}>
        <Text style={styles.label}>Name</Text>
        <TextInput style={styles.input} value={currentStudent.name} editable={false} />
        <Text style={styles.label}>Student details</Text>
        <TextInput style={styles.input} value={`${currentStudent.major} • ${currentStudent.year}`} editable={false} />
        <Text style={styles.label}>Bio</Text>
        <TextInput
          multiline
          style={[styles.input, styles.textArea]}
          defaultValue="I like building things, finding new campus cafes, and meeting people who are curious about the world."
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Profile Strength</Text>
        <View style={styles.strengthTrack}>
          <View style={styles.strengthFill} />
        </View>
        <Text style={styles.subtle}>Add 3 prompts, 4 photos, and verify your student email for best results.</Text>
      </View>

      <View style={styles.safetyGrid}>
        <SafetyItem icon="school" label="College-only discovery" />
        <SafetyItem icon="camera" label="Photo verification" />
        <SafetyItem icon="flag" label="Report and block" />
        <SafetyItem icon="eye-off" label="Pause visibility" />
      </View>
    </ScrollView>
  );
}

function SafetyItem({ icon, label }: { icon: keyof typeof Ionicons.glyphMap; label: string }) {
  return (
    <View style={styles.safetyItem}>
      <Ionicons name={icon} size={21} color={palette.teal} />
      <Text style={styles.safetyText}>{label}</Text>
    </View>
  );
}

function TabButton({
  active,
  icon,
  label,
  onPress
}: {
  active: boolean;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.tabButton}>
      <Ionicons name={icon} size={23} color={active ? palette.coral : palette.muted} />
      <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
    </Pressable>
  );
}

function getCompatibility(studentInterests: string[], matchInterests: string[]) {
  const shared = matchInterests.filter((interest) => studentInterests.includes(interest));
  const score = Math.min(96, 58 + shared.length * 9 + Math.floor(matchInterests.length / 2));
  return { score, shared };
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: palette.paper
  },
  shell: {
    flex: 1,
    paddingHorizontal: 18
  },
  authScreen: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24
  },
  brandMark: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: palette.coral,
    borderRadius: 18,
    height: 58,
    justifyContent: "center",
    marginBottom: 18,
    width: 58
  },
  logo: {
    color: palette.ink,
    fontSize: 20,
    fontWeight: "800"
  },
  logoSmall: {
    color: palette.ink,
    fontSize: 18,
    fontWeight: "800"
  },
  authTitle: {
    color: palette.ink,
    fontSize: 38,
    fontWeight: "900",
    lineHeight: 43,
    marginTop: 28
  },
  authCopy: {
    color: palette.muted,
    fontSize: 16,
    lineHeight: 24,
    marginTop: 14
  },
  authPanel: {
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 32,
    padding: 16
  },
  topBar: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: 12,
    paddingTop: 12
  },
  iconButton: {
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderRadius: 8,
    borderWidth: 1,
    height: 42,
    justifyContent: "center",
    width: 42
  },
  label: {
    color: palette.ink,
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 8,
    marginTop: 10
  },
  input: {
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderRadius: 8,
    borderWidth: 1,
    color: palette.ink,
    fontSize: 15,
    minHeight: 48,
    paddingHorizontal: 14
  },
  textArea: {
    minHeight: 112,
    paddingTop: 12,
    textAlignVertical: "top"
  },
  primaryButton: {
    alignItems: "center",
    backgroundColor: palette.ink,
    borderRadius: 8,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    marginTop: 16,
    minHeight: 52
  },
  primaryButtonText: {
    color: palette.paper,
    fontSize: 15,
    fontWeight: "800"
  },
  buttonDisabled: {
    opacity: 0.6
  },
  finePrint: {
    color: palette.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 12
  },
  discover: {
    paddingBottom: 110
  },
  heroPhoto: {
    height: 520,
    justifyContent: "flex-end",
    overflow: "hidden"
  },
  photoRadius: {
    borderRadius: 8
  },
  photoOverlay: {
    flex: 1,
    justifyContent: "space-between",
    padding: 16
  },
  badgeRow: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  scoreBadge: {
    alignItems: "center",
    backgroundColor: palette.gold,
    borderRadius: 999,
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  scoreText: {
    color: palette.ink,
    fontSize: 13,
    fontWeight: "900"
  },
  verifiedBadge: {
    alignItems: "center",
    backgroundColor: "rgba(8,126,139,0.88)",
    borderRadius: 999,
    flexDirection: "row",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 8
  },
  verifiedText: {
    color: palette.paper,
    fontSize: 12,
    fontWeight: "800"
  },
  profileName: {
    color: palette.paper,
    fontSize: 36,
    fontWeight: "900"
  },
  profileMeta: {
    color: "#f5eee9",
    fontSize: 15,
    fontWeight: "700",
    marginTop: 4
  },
  section: {
    marginTop: 20
  },
  sectionTitle: {
    color: palette.ink,
    fontSize: 17,
    fontWeight: "900",
    marginBottom: 10
  },
  body: {
    color: palette.ink,
    fontSize: 16,
    lineHeight: 23
  },
  lookingFor: {
    color: palette.teal,
    fontSize: 15,
    fontWeight: "800",
    lineHeight: 22,
    marginTop: 10
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  chip: {
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  chipStrong: {
    backgroundColor: palette.mint,
    borderColor: "#8bd6a0"
  },
  chipText: {
    color: palette.muted,
    fontSize: 13,
    fontWeight: "700"
  },
  chipTextStrong: {
    color: palette.ink
  },
  prompt: {
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 14,
    padding: 16
  },
  promptQuestion: {
    color: palette.muted,
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 8
  },
  promptAnswer: {
    color: palette.ink,
    fontSize: 18,
    fontWeight: "800",
    lineHeight: 25
  },
  actionRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 16,
    justifyContent: "center",
    marginTop: 22
  },
  roundAction: {
    alignItems: "center",
    borderRadius: 999,
    height: 64,
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { height: 4, width: 0 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    width: 64
  },
  passAction: {
    backgroundColor: "#ffffff"
  },
  starAction: {
    backgroundColor: palette.gold
  },
  likeAction: {
    backgroundColor: palette.coral
  },
  listScreen: {
    paddingBottom: 110
  },
  screenTitle: {
    color: palette.ink,
    fontSize: 30,
    fontWeight: "900",
    marginTop: 10
  },
  subtle: {
    color: palette.muted,
    fontSize: 13,
    lineHeight: 19
  },
  matchRow: {
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    marginTop: 14,
    padding: 12
  },
  avatar: {
    borderRadius: 8,
    height: 58,
    overflow: "hidden",
    width: 58
  },
  matchText: {
    flex: 1
  },
  matchName: {
    color: palette.ink,
    fontSize: 16,
    fontWeight: "900"
  },
  unread: {
    alignItems: "center",
    backgroundColor: palette.coral,
    borderRadius: 999,
    height: 25,
    justifyContent: "center",
    width: 25
  },
  unreadText: {
    color: palette.paper,
    fontSize: 12,
    fontWeight: "900"
  },
  chatScreen: {
    flex: 1,
    paddingBottom: 78
  },
  chatHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    marginBottom: 12
  },
  conversationTip: {
    alignItems: "flex-start",
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    padding: 12
  },
  tipText: {
    color: palette.ink,
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 19
  },
  messages: {
    gap: 10,
    paddingVertical: 16
  },
  messageBubble: {
    borderRadius: 8,
    maxWidth: "82%",
    paddingHorizontal: 13,
    paddingVertical: 10
  },
  myMessage: {
    alignSelf: "flex-end",
    backgroundColor: palette.ink
  },
  theirMessage: {
    alignSelf: "flex-start",
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderWidth: 1
  },
  messageText: {
    color: palette.ink,
    fontSize: 15,
    lineHeight: 21
  },
  myMessageText: {
    color: palette.paper
  },
  composer: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    paddingBottom: 8
  },
  composerInput: {
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    minHeight: 48,
    paddingHorizontal: 14
  },
  sendButton: {
    alignItems: "center",
    backgroundColor: palette.teal,
    borderRadius: 8,
    height: 48,
    justifyContent: "center",
    width: 48
  },
  profileScreen: {
    paddingBottom: 110
  },
  profilePanel: {
    marginTop: 14
  },
  strengthTrack: {
    backgroundColor: "#ffffff",
    borderRadius: 999,
    height: 12,
    overflow: "hidden"
  },
  strengthFill: {
    backgroundColor: palette.teal,
    height: 12,
    width: "76%"
  },
  safetyGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 18
  },
  safetyItem: {
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 12,
    width: "48%"
  },
  safetyText: {
    color: palette.ink,
    flex: 1,
    fontSize: 12,
    fontWeight: "800"
  },
  tabBar: {
    alignItems: "center",
    alignSelf: "center",
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderRadius: 8,
    borderWidth: 1,
    bottom: 14,
    flexDirection: "row",
    height: 64,
    justifyContent: "space-around",
    paddingHorizontal: 8,
    position: "absolute",
    width: "100%"
  },
  tabButton: {
    alignItems: "center",
    flex: 1,
    gap: 3,
    justifyContent: "center"
  },
  tabLabel: {
    color: palette.muted,
    fontSize: 11,
    fontWeight: "800"
  },
  tabLabelActive: {
    color: palette.coral
  }
});
