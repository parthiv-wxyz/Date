import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import {
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator
} from "react-native";
import { palette } from "../constants/palette";
import type { StudentProfile } from "../lib/profileMapper";

type DiscoverCardProps = {
  compatibility: { score: number; shared: string[] };
  onDecision: (decision: "pass" | "like" | "super_like") => void;
  profile: StudentProfile;
  onReport: (reportedId: string, reason: string, notes: string) => Promise<void>;
};

const REPORT_REASONS = [
  "Inappropriate content",
  "Harassment",
  "Fake profile / Spam",
  "Underage",
  "Other"
];

export default function DiscoverCard({ compatibility, onDecision, profile, onReport }: DiscoverCardProps) {
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]!);
  const [reportNotes, setReportNotes] = useState("");
  const [isReporting, setIsReporting] = useState(false);

  async function handleReportSubmit() {
    setIsReporting(true);
    try {
      await onReport(profile.id, reportReason, reportNotes);
      Alert.alert("Report Submitted", "Thank you. We have received your report and are reviewing it.");
      setReportModalVisible(false);
      setReportNotes("");
      onDecision("pass"); // Automatically skip the reported user card
    } catch (e) {
      Alert.alert("Error", "Could not submit report.");
    } finally {
      setIsReporting(false);
    }
  }

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.discover}>
      <ImageBackground source={{ uri: profile.photo }} imageStyle={styles.photoRadius} style={styles.heroPhoto}>
        <LinearGradient colors={["transparent", "rgba(16,24,32,0.88)"]} style={styles.photoOverlay}>
          <View style={styles.badgeRow}>
            <View style={styles.badgeRowLeft}>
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
            <Pressable onPress={() => setReportModalVisible(true)} style={styles.reportIconBtn}>
              <Ionicons name="flag" size={18} color="rgba(255, 255, 255, 0.8)" />
            </Pressable>
          </View>
          
          <View>
            <Text style={styles.profileName}>
              {profile.name}, {profile.age}
            </Text>
            <Text style={styles.profileMeta}>
              {profile.major} • {profile.year} • {profile.distance}
            </Text>
          </View>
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

      {/* Report Modal */}
      <Modal visible={reportModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Report {profile.name}?</Text>
              <Pressable onPress={() => setReportModalVisible(false)}>
                <Ionicons name="close" size={24} color={palette.ink} />
              </Pressable>
            </View>

            <Text style={styles.label}>Select a Reason</Text>
            <View style={styles.reasonsContainer}>
              {REPORT_REASONS.map((reason) => (
                <Pressable
                  key={reason}
                  onPress={() => setReportReason(reason)}
                  style={[
                    styles.reasonBtn,
                    reportReason === reason && styles.reasonBtnSelected
                  ]}
                >
                  <Text style={[
                    styles.reasonBtnText,
                    reportReason === reason && styles.reasonBtnTextSelected
                  ]}>
                    {reason}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={[styles.label, { marginTop: 16 }]}>Additional Details (Optional)</Text>
            <TextInput
              style={styles.input}
              value={reportNotes}
              onChangeText={setReportNotes}
              placeholder="Tell us what went wrong..."
            />

            <Pressable
              disabled={isReporting}
              onPress={handleReportSubmit}
              style={[styles.submitBtn, isReporting && styles.submitBtnDisabled]}
            >
              {isReporting ? (
                <ActivityIndicator color={palette.paper} />
              ) : (
                <Text style={styles.submitBtnText}>Submit Report</Text>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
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
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  badgeRowLeft: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center"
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
  reportIconBtn: {
    backgroundColor: "rgba(16, 24, 32, 0.4)",
    borderRadius: 999,
    height: 38,
    width: 38,
    alignItems: "center",
    justifyContent: "center"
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
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 38,
    paddingHorizontal: 14,
    justifyContent: "center"
  },
  chipStrong: {
    backgroundColor: palette.mint,
    borderColor: "#b7e4c7"
  },
  chipText: {
    color: palette.muted,
    fontSize: 14,
    fontWeight: "700"
  },
  chipTextStrong: {
    color: "#1b4332"
  },
  prompt: {
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 20,
    padding: 18
  },
  promptQuestion: {
    color: palette.muted,
    fontSize: 13,
    fontWeight: "800"
  },
  promptAnswer: {
    color: palette.ink,
    fontSize: 20,
    fontWeight: "900",
    lineHeight: 28,
    marginTop: 10
  },
  actionRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 20,
    justifyContent: "center",
    marginTop: 32
  },
  roundAction: {
    alignItems: "center",
    borderRadius: 999,
    height: 64,
    justifyContent: "center",
    width: 64
  },
  passAction: {
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderWidth: 1
  },
  starAction: {
    backgroundColor: palette.gold
  },
  likeAction: {
    backgroundColor: palette.coral
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(16, 24, 32, 0.4)",
    justifyContent: "flex-end"
  },
  modalContent: {
    backgroundColor: palette.paper,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "85%",
    padding: 24
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20
  },
  modalTitle: {
    color: palette.ink,
    fontSize: 18,
    fontWeight: "900"
  },
  label: {
    color: palette.ink,
    fontSize: 14,
    fontWeight: "800",
    marginBottom: 10
  },
  reasonsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16
  },
  reasonBtn: {
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 14
  },
  reasonBtnSelected: {
    backgroundColor: palette.coral,
    borderColor: palette.coral
  },
  reasonBtnText: {
    color: palette.muted,
    fontSize: 13,
    fontWeight: "700"
  },
  reasonBtnTextSelected: {
    color: palette.paper
  },
  input: {
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderRadius: 8,
    borderWidth: 1,
    color: palette.ink,
    fontSize: 15,
    minHeight: 48,
    paddingHorizontal: 14,
    marginBottom: 20
  },
  submitBtn: {
    alignItems: "center",
    backgroundColor: palette.ink,
    borderRadius: 8,
    minHeight: 48,
    justifyContent: "center"
  },
  submitBtnDisabled: {
    opacity: 0.6
  },
  submitBtnText: {
    color: palette.paper,
    fontSize: 15,
    fontWeight: "800"
  }
});
