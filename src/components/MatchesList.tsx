import { Ionicons } from "@expo/vector-icons";
import { ImageBackground, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { palette } from "../constants/palette";
import type { StudentProfile } from "../lib/profileMapper";

export type Match = {
  id: string;
  profile: StudentProfile;
  lastMessage: string;
  unread: number;
};

type MatchesListProps = {
  matches: Match[];
  onOpen: (id: string) => void;
};

export default function MatchesList({ matches, onOpen }: { matches: Match[]; onOpen: (id: string) => void }) {
  return (
    <ScrollView contentContainerStyle={styles.listScreen}>
      <Text style={styles.screenTitle}>Matches</Text>
      <Text style={styles.subtle}>Chat unlocks only after a mutual like.</Text>
      
      {matches.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="heart-dislike-outline" size={48} color={palette.muted} />
          <Text style={styles.emptyText}>No matches yet. Keep exploring!</Text>
        </View>
      ) : (
        matches.map((match) => (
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
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  listScreen: {
    paddingBottom: 110,
    flexGrow: 1
  },
  screenTitle: {
    color: palette.ink,
    fontSize: 28,
    fontWeight: "900",
    marginTop: 16
  },
  subtle: {
    color: palette.muted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 64,
    gap: 16
  },
  emptyText: {
    color: palette.muted,
    fontSize: 16,
    fontWeight: "600"
  },
  matchRow: {
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 14,
    marginTop: 16,
    minHeight: 88,
    padding: 14
  },
  avatar: {
    borderRadius: 999,
    height: 58,
    width: 58,
    overflow: "hidden"
  },
  matchText: {
    flex: 1,
    justifyContent: "center"
  },
  matchName: {
    color: palette.ink,
    fontSize: 17,
    fontWeight: "900"
  },
  unread: {
    alignItems: "center",
    backgroundColor: palette.coral,
    borderRadius: 999,
    height: 24,
    justifyContent: "center",
    width: 24
  },
  unreadText: {
    color: palette.paper,
    fontSize: 12,
    fontWeight: "900"
  }
});
