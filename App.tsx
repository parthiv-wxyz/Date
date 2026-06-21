import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
  ActivityIndicator
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

import { palette } from "./src/constants/palette";
import TabButton from "./src/components/TabButton";
import DiscoverCard from "./src/components/DiscoverCard";
import MatchesList, { Match } from "./src/components/MatchesList";
import ChatView, { Message } from "./src/components/ChatView";
import AuthScreen from "./src/screens/AuthScreen";
import ProfileScreen from "./src/screens/ProfileScreen";
import OnboardingScreen from "./src/screens/OnboardingScreen";
import { mapDbProfileToStudentProfile, StudentProfile } from "./src/lib/profileMapper";
import { demoProfiles, demoMatches, demoMessages } from "./src/lib/mockData";
import { 
  hasSupabaseConfig, 
  startSupabaseAuthLifecycle, 
  supabase 
} from "./src/lib/supabase";
import {
  fetchDiscoverProfiles,
  createSwipe,
  fetchMatches,
  fetchMessages,
  sendMessage as sendMessageApi,
  subscribeToMessages,
  submitReport,
  blockMatch,
  subscribeToMatches
} from "./src/lib/datingApi";
import type { ProfileRow } from "./src/types";

export default function App() {
  return (
    <SafeAreaProvider>
      <CampusSparkApp />
    </SafeAreaProvider>
  );
}

function CampusSparkApp() {
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);
  const [isDemo, setIsDemo] = useState(true);
  const [myProfile, setMyProfile] = useState<Partial<ProfileRow> | null>(null);
  const [authEmail, setAuthEmail] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [authDob, setAuthDob] = useState("");
  
  const [activeTab, setActiveTab] = useState<"discover" | "matches" | "profile">("discover");
  const [discoverProfiles, setDiscoverProfiles] = useState<StudentProfile[]>([]);
  const [discoverIndex, setDiscoverIndex] = useState(0);
  const [blockedUserIds, setBlockedUserIds] = useState<string[]>([]);
  
  const [matches, setMatches] = useState<Match[]>([]);
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Record<string, Message[]>>({});
  const [composer, setComposer] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Filter discover profiles to exclude reported/blocked users
  const filteredDiscoverProfiles = useMemo(() => {
    return discoverProfiles.filter(p => !blockedUserIds.includes(p.id));
  }, [discoverProfiles, blockedUserIds]);

  const activeProfile = useMemo(() => {
    if (filteredDiscoverProfiles.length === 0) return null;
    return filteredDiscoverProfiles[discoverIndex % filteredDiscoverProfiles.length] || null;
  }, [filteredDiscoverProfiles, discoverIndex]);

  const compatibility = useMemo(() => {
    if (!myProfile || !activeProfile) return { score: 50, shared: [] };
    return getCompatibility(myProfile.interests || [], activeProfile.interests);
  }, [myProfile, activeProfile]);

  const selectedMatch = useMemo(() => {
    return matches.find((match) => match.id === selectedMatchId) ?? null;
  }, [matches, selectedMatchId]);

  // Determine if onboarding is required
  const needsOnboarding = useMemo(() => {
    if (!myProfile) return false;
    return myProfile.full_name === "New Student" || !myProfile.avatar_url;
  }, [myProfile]);

  // Auth Lifecycle Setup
  useEffect(() => {
    const unsubscribeAuth = startSupabaseAuthLifecycle();

    if (hasSupabaseConfig && supabase) {
      setIsDemo(false);
      
      // Get initial session
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user) {
          setSessionUserId(session.user.id);
        }
      });

      // Listen to auth changes
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) {
          setSessionUserId(session.user.id);
        } else {
          setSessionUserId(null);
          setMyProfile(null);
        }
      });

      return () => {
        subscription.unsubscribe();
        unsubscribeAuth();
      };
    }

    return unsubscribeAuth;
  }, []);

  // Fetch User Profile when Logged In
  useEffect(() => {
    if (!sessionUserId) return;
    
    if (isDemo) {
      return;
    }

    loadUserProfile();
  }, [sessionUserId, isDemo]);

  // Load Location Services on Sign In
  useEffect(() => {
    if (sessionUserId) {
      requestLocation();
    }
  }, [sessionUserId]);

  // Load discover profiles when authenticated profile is loaded and onboarding completed
  useEffect(() => {
    if (!sessionUserId || !myProfile || needsOnboarding) return;
    loadDiscoverData();
  }, [sessionUserId, myProfile, needsOnboarding]);

  // Load matches when entering Matches tab
  useEffect(() => {
    if (activeTab === "matches" && sessionUserId) {
      loadMatchesData();
    }
  }, [activeTab, sessionUserId]);

  // Subscribe to matches realtime updates
  useEffect(() => {
    if (!sessionUserId || isDemo) return;

    const channel = subscribeToMatches(sessionUserId, () => {
      loadMatchesData();
    });

    return () => {
      if (channel && supabase) {
        supabase.removeChannel(channel);
      }
    };
  }, [sessionUserId, isDemo]);

  // Load messages & subscribe when a chat match is opened
  useEffect(() => {
    if (!selectedMatchId || isDemo) return;

    loadMessagesData(selectedMatchId);

    // Subscribe to realtime messages
    const channel = subscribeToMessages(selectedMatchId, (newMsg) => {
      const msg: Message = {
        id: newMsg.id,
        sender: newMsg.sender_id === sessionUserId ? "me" : "them",
        text: newMsg.body
      };
      setMessages((prev) => ({
        ...prev,
        [selectedMatchId]: [...(prev[selectedMatchId] || []), msg]
      }));
    });

    return () => {
      if (channel && supabase) {
        supabase.removeChannel(channel);
      }
    };
  }, [selectedMatchId]);

  async function requestLocation() {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === "granted") {
        const location = await Location.getCurrentPositionAsync({});
        const { latitude, longitude } = location.coords;
        await handleSaveProfile({ latitude, longitude });
      }
    } catch (e) {
      console.warn("Location permission or acquisition failed:", e);
    }
  }

  async function loadUserProfile() {
    setIsLoading(true);
    try {
      if (!supabase) return;
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", sessionUserId!)
        .single();

      if (error && error.code !== "PGRST116") {
        throw error;
      }

      if (data) {
        setMyProfile(data);
      } else {
        // Create initial default profile (triggers OnboardingScreen route)
        const { data: { user } } = await supabase.auth.getUser();
        const initialProfile: ProfileRow = {
          id: sessionUserId!,
          full_name: "New Student",
          college_email: authEmail || user?.email || "student@campus.edu",
          phone_number: authPhone || "9876543210",
          date_of_birth: authDob || "2000-01-01",
          college_name: "Education / School",
          graduation_year: 2028,
          major: "Occupation / Job",
          pronouns: null,
          bio: "",
          looking_for: "Meaningful connections",
          avatar_url: "",
          photo_urls: [],
          interests: [],
          prompts: [],
          dealbreakers: [],
          latitude: null,
          longitude: null,
          is_visible: true,
          is_paused: false,
          verification: "pending",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };

        const { data: created, error: insertErr } = await supabase
          .from("profiles")
          .upsert(initialProfile)
          .select()
          .single();

        if (insertErr) throw insertErr;
        setMyProfile(created);
      }
    } catch (error) {
      console.error("Error fetching/creating profile:", error);
    } finally {
      setIsLoading(false);
    }
  }

  async function loadDiscoverData() {
    if (isDemo) {
      setDiscoverProfiles(demoProfiles);
      return;
    }

    try {
      const data = await fetchDiscoverProfiles(sessionUserId!);
      const mapped = data.map(mapDbProfileToStudentProfile);
      setDiscoverProfiles(mapped);
    } catch (error) {
      console.error("Error loading discover data:", error);
    }
  }

  async function loadMatchesData() {
    if (isDemo) {
      return;
    }

    try {
      const matchesData = await fetchMatches();
      if (!matchesData || matchesData.length === 0) {
        setMatches([]);
        return;
      }

      // Filter out blocked matches
      const activeMatches = matchesData.filter(m => m.status === "active");

      // Fetch partner profiles
      const partnerIds = activeMatches.map(m => m.user_one === sessionUserId ? m.user_two : m.user_one);
      
      if (partnerIds.length === 0) {
        setMatches([]);
        return;
      }

      const { data: profilesData, error } = await supabase!
        .from("profiles")
        .select("*")
        .in("id", partnerIds);

      if (error) throw error;

      const mappedMatches: Match[] = [];
      for (const match of activeMatches) {
        const partnerProfile = profilesData?.find(p => p.id === (match.user_one === sessionUserId ? match.user_two : match.user_one));
        if (partnerProfile) {
          const studentProfile = mapDbProfileToStudentProfile(partnerProfile);
          
          // Get last message text
          let lastMsgText = "Matched! Start with a profile-specific opener.";
          const { data: messagesData } = await supabase!
            .from("messages")
            .select("body")
            .eq("match_id", match.id)
            .order("created_at", { ascending: false })
            .limit(1);
          
          if (messagesData && messagesData[0]) {
            lastMsgText = messagesData[0].body;
          }

          mappedMatches.push({
            id: match.id,
            profile: studentProfile,
            lastMessage: lastMsgText,
            unread: 0
          });
        }
      }
      setMatches(mappedMatches);
    } catch (error) {
      console.error("Error loading matches:", error);
    }
  }

  async function loadMessagesData(matchId: string) {
    try {
      const data = await fetchMessages(matchId);
      const mapped = data.map((msg) => ({
        id: msg.id,
        sender: msg.sender_id === sessionUserId ? ("me" as const) : ("them" as const),
        text: msg.body
      }));
      setMessages((prev) => ({
        ...prev,
        [matchId]: mapped
      }));
    } catch (error) {
      console.error("Error loading messages:", error);
    }
  }

  function handleSignInSuccess(email: string, phoneNumber: string, dob: string, demo: boolean) {
    setAuthEmail(email);
    setAuthPhone(phoneNumber);
    setAuthDob(dob);
    if (demo) {
      setIsDemo(true);
      setSessionUserId("demo-user");
      // Set name to "New Student" so demo logs in to Onboarding Screen automatically for full experience testing!
      setMyProfile({
        id: "demo-user",
        full_name: "New Student",
        college_email: email,
        phone_number: phoneNumber,
        date_of_birth: dob,
        college_name: "Education / School",
        graduation_year: 2028,
        major: "Occupation / Job",
        bio: "",
        looking_for: "Meaningful connections",
        avatar_url: "",
        photo_urls: [],
        interests: [],
        prompts: [],
        verification: "pending"
      });
      setMatches([]);
      setMessages({});
    } else {
      setIsDemo(false);
    }
  }

  async function handleLogout() {
    if (isDemo) {
      setSessionUserId(null);
      setMyProfile(null);
      return;
    }

    if (supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) {
        Alert.alert("Logout Failed", error.message);
      }
    }
  }

  async function handleSaveProfile(updatedFields: Partial<ProfileRow>) {
    if (isDemo) {
      setMyProfile((prev) => ({ ...prev, ...updatedFields }));
      return;
    }

    if (supabase && sessionUserId) {
      const { data, error } = await supabase
        .from("profiles")
        .update(updatedFields)
        .eq("id", sessionUserId)
        .select()
        .single();

      if (error) throw error;
      setMyProfile(data);
    }
  }

  async function handleCompleteOnboarding(onboardingData: Partial<ProfileRow>) {
    await handleSaveProfile(onboardingData);
  }

  async function handleDecision(decision: "pass" | "like" | "super_like") {
    if (!activeProfile) return;

    if (isDemo) {
      if (decision !== "pass" && activeProfile.id === "maya") {
        const newMatch: Match = {
          id: `match-${Date.now()}`,
          profile: activeProfile,
          lastMessage: "You matched! Start with a profile-specific opener.",
          unread: 0
        };
        setMatches((existing) => [newMatch, ...existing]);
        Alert.alert("It's a match", `You and ${activeProfile.name} liked each other. Chat is now unlocked.`);
      }
      setDiscoverIndex((value) => value + 1);
      return;
    }

    try {
      await createSwipe(activeProfile.id, decision, compatibility.score);
      
      // Mutual matching logic (check matches)
      if (decision !== "pass") {
        setTimeout(async () => {
          await loadMatchesData();
        }, 800);
      }
    } catch (error) {
      console.error("Error saving swipe decision:", error);
    } finally {
      setDiscoverIndex((value) => value + 1);
    }
  }

  async function handleReportUser(reportedId: string, reason: string, notes: string) {
    if (isDemo) {
      setBlockedUserIds((prev) => [...prev, reportedId]);
      return;
    }
    try {
      await submitReport(reportedId, reason, notes);
      setBlockedUserIds((prev) => [...prev, reportedId]);
    } catch (e) {
      console.error("Error reporting user:", e);
      throw e;
    }
  }

  async function handleBlockMatch() {
    if (isDemo) {
      setMatches((prev) => prev.filter(m => m.id !== selectedMatchId));
      return;
    }
    if (selectedMatchId) {
      try {
        await blockMatch(selectedMatchId);
        await loadMatchesData();
      } catch (e) {
        console.error("Error blocking match:", e);
        throw e;
      }
    }
  }

  async function handleReportMatch(reason: string, notes: string) {
    if (isDemo) {
      setMatches((prev) => prev.filter(m => m.id !== selectedMatchId));
      return;
    }
    if (selectedMatchId && selectedMatch) {
      try {
        await submitReport(selectedMatch.profile.id, reason, notes);
        await blockMatch(selectedMatchId);
        await loadMatchesData();
      } catch (e) {
        console.error("Error reporting match:", e);
        throw e;
      }
    }
  }

  async function handleSendMessage() {
    if (!selectedMatchId || !composer.trim()) return;

    const text = composer.trim();
    
    if (isDemo) {
      const nextMessage = {
        id: `msg-${Date.now()}`,
        sender: "me" as const,
        text
      };
      setMessages((current) => ({
        ...current,
        [selectedMatchId]: [...(current[selectedMatchId] ?? []), nextMessage]
      }));
      setComposer("");
      return;
    }

    try {
      setComposer("");
      await sendMessageApi(selectedMatchId, text);
      // Wait briefly to reload list screen text
      setTimeout(() => {
        loadMatchesData();
      }, 500);
    } catch (error) {
      Alert.alert("Failed to send", "Could not send the message.");
    }
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeLoading}>
        <ActivityIndicator size="large" color={palette.coral} />
        <Text style={styles.loadingText}>Configuring your campus space...</Text>
      </SafeAreaView>
    );
  }

  if (!sessionUserId || !myProfile) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar style="dark" />
        <AuthScreen onSignInSuccess={handleSignInSuccess} />
      </SafeAreaView>
    );
  }

  // Render onboarding flow if profile is incomplete
  if (needsOnboarding) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar style="dark" />
        <View style={styles.shell}>
          <OnboardingScreen onSubmit={handleCompleteOnboarding} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <View style={styles.shell}>
        {/* Top Header bar */}
        {activeTab !== "matches" || !selectedMatchId ? (
          <View style={styles.topBar}>
            <View>
              <Text style={styles.logoSmall}>Spark</Text>
              <Text style={styles.subtle}>{myProfile.major || "Spark User"}</Text>
            </View>
            <View style={styles.iconButton}>
              <Ionicons name="shield-checkmark" size={22} color={palette.teal} />
            </View>
          </View>
        ) : null}

        {/* Tab Content Router */}
        {activeTab === "discover" && activeProfile ? (
          <DiscoverCard
            compatibility={compatibility}
            onDecision={handleDecision}
            profile={activeProfile}
            onReport={handleReportUser}
          />
        ) : activeTab === "discover" ? (
          <View style={styles.emptyDiscover}>
            <Ionicons name="people-outline" size={48} color={palette.muted} />
            <Text style={styles.emptyDiscoverText}>No profiles left in your community!</Text>
            <Pressable onPress={loadDiscoverData} style={styles.refreshBtn}>
              <Text style={styles.refreshBtnText}>Refresh Discover</Text>
            </Pressable>
          </View>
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
            onSend={handleSendMessage}
            onBlockMatch={handleBlockMatch}
            onReportMatch={handleReportMatch}
          />
        ) : null}

        {activeTab === "profile" ? (
          <ProfileScreen 
            profile={myProfile} 
            onSave={handleSaveProfile} 
            onLogout={handleLogout} 
          />
        ) : null}

        {/* Navigation Tab Bar */}
        {(!selectedMatchId || activeTab !== "matches") && (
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
        )}
      </View>
    </SafeAreaView>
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
  safeLoading: {
    flex: 1,
    backgroundColor: palette.paper,
    justifyContent: "center",
    alignItems: "center",
    gap: 16
  },
  loadingText: {
    color: palette.muted,
    fontSize: 16,
    fontWeight: "700"
  },
  shell: {
    flex: 1,
    paddingHorizontal: 18
  },
  topBar: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: 12,
    paddingTop: 12
  },
  logoSmall: {
    color: palette.ink,
    fontSize: 18,
    fontWeight: "800"
  },
  subtle: {
    color: palette.muted,
    fontSize: 12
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
  emptyDiscover: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingBottom: 110,
    gap: 12
  },
  emptyDiscoverText: {
    color: palette.muted,
    fontSize: 16,
    fontWeight: "700"
  },
  refreshBtn: {
    backgroundColor: palette.ink,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 8,
    marginTop: 8
  },
  refreshBtnText: {
    color: palette.paper,
    fontSize: 14,
    fontWeight: "800"
  }
});
