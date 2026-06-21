import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  Modal,
  Alert,
  ActivityIndicator
} from "react-native";
import { palette } from "../constants/palette";
import type { Match } from "./MatchesList";

export type Message = {
  id: string;
  sender: "me" | "them";
  text: string;
};

type ChatViewProps = {
  composer: string;
  match: Match;
  messages: Message[];
  onBack: () => void;
  onChangeComposer: (value: string) => void;
  onSend: () => void;
  onBlockMatch: () => Promise<void>;
  onReportMatch: (reason: string, notes: string) => Promise<void>;
};

const REPORT_REASONS = [
  "Inappropriate messages",
  "Harassment / Abuse",
  "Spam / Scammer",
  "Off-platform behavior",
  "Other"
];

export default function ChatView({
  composer,
  match,
  messages,
  onBack,
  onChangeComposer,
  onSend,
  onBlockMatch,
  onReportMatch
}: ChatViewProps) {
  const [safetyModalVisible, setSafetyModalVisible] = useState(false);
  const [reportModalVisible, setReportModalVisible] = useState(false);
  
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]!);
  const [reportNotes, setReportNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleBlock() {
    Alert.alert(
      "Block student?",
      `Are you sure you want to block ${match.profile.name}? This will permanently remove the match and chat history.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Block",
          style: "destructive",
          onPress: async () => {
            setIsSubmitting(true);
            try {
              await onBlockMatch();
              Alert.alert("Blocked", "You will no longer receive messages from this student.");
              setSafetyModalVisible(false);
              onBack(); // Go back to matches list
            } catch (e) {
              Alert.alert("Error", "Could not block student.");
            } finally {
              setIsSubmitting(false);
            }
          }
        }
      ]
    );
  }

  async function handleReportSubmit() {
    setIsSubmitting(true);
    try {
      await onReportMatch(reportReason, reportNotes);
      Alert.alert("Report Submitted", "Thank you. We have received your report and the user has been blocked.");
      setReportModalVisible(false);
      setSafetyModalVisible(false);
      setReportNotes("");
      onBack(); // Go back to matches list
    } catch (e) {
      Alert.alert("Error", "Could not submit report.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 88 : 0}
      style={styles.chatScreen}
    >
      <View style={styles.chatHeader}>
        <Pressable onPress={onBack} style={styles.iconButton}>
          <Ionicons name="arrow-back" size={22} color={palette.ink} />
        </Pressable>
        <View style={styles.headerInfo}>
          <Text style={styles.matchName}>{match.profile.name}</Text>
          <Text style={styles.subtle}>Matched through shared interests</Text>
        </View>
        <Pressable onPress={() => setSafetyModalVisible(true)} style={[styles.iconButton, styles.safetyBtn]}>
          <Ionicons name="shield-half" size={20} color={palette.teal} />
        </Pressable>
      </View>

      {match.profile.interests.length > 0 || match.profile.prompts.length > 0 ? (
        <View style={styles.conversationTip}>
          <Ionicons name="bulb" size={18} color={palette.teal} />
          <Text style={styles.tipText} numberOfLines={2}>
            {match.profile.prompts[0]?.answer
              ? `Ask about ${match.profile.interests[0] || "interests"} or reply to: "${match.profile.prompts[0].answer}"`
              : `Ask about ${match.profile.interests[0] || "their favorite interests"}`}
          </Text>
        </View>
      ) : null}

      <ScrollView contentContainerStyle={styles.messages}>
        {messages.map((message) => (
          <View
            key={message.id}
            style={[
              styles.messageBubble,
              message.sender === "me" ? styles.myMessage : styles.theirMessage
            ]}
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

      {/* Safety Actions Modal */}
      <Modal visible={safetyModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Safety Options</Text>
              <Pressable onPress={() => setSafetyModalVisible(false)}>
                <Ionicons name="close" size={24} color={palette.ink} />
              </Pressable>
            </View>

            <Text style={styles.safetyIntro}>
              We take student safety seriously. What would you like to do?
            </Text>

            <Pressable onPress={handleBlock} style={[styles.actionButton, styles.blockBtn]}>
              <Ionicons name="ban" size={20} color={palette.coral} />
              <Text style={styles.blockBtnText}>Block Student</Text>
            </Pressable>

            <Pressable onPress={() => setReportModalVisible(true)} style={[styles.actionButton, styles.reportBtn]}>
              <Ionicons name="flag" size={20} color={palette.ink} />
              <Text style={styles.reportBtnText}>Report Student</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Report Modal */}
      <Modal visible={reportModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Report {match.profile.name}?</Text>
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
                    styles.reasonOptionBtn,
                    reportReason === reason && styles.reasonOptionBtnSelected
                  ]}
                >
                  <Text style={[
                    styles.reasonOptionText,
                    reportReason === reason && styles.reasonOptionTextSelected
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
              placeholder="Provide context on inappropriate behavior..."
            />

            <Pressable
              disabled={isSubmitting}
              onPress={handleReportSubmit}
              style={[styles.submitBtn, isSubmitting && styles.submitBtnDisabled]}
            >
              {isSubmitting ? (
                <ActivityIndicator color={palette.paper} />
              ) : (
                <Text style={styles.submitBtnText}>Submit Report & Block</Text>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  chatScreen: {
    flex: 1
  },
  chatHeader: {
    alignItems: "center",
    borderBottomColor: palette.line,
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: 14,
    paddingBottom: 14,
    paddingTop: 10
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
  safetyBtn: {
    borderColor: palette.line
  },
  headerInfo: {
    flex: 1
  },
  matchName: {
    color: palette.ink,
    fontSize: 17,
    fontWeight: "900"
  },
  subtle: {
    color: palette.muted,
    fontSize: 12
  },
  conversationTip: {
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
    padding: 12
  },
  tipText: {
    color: palette.teal,
    flex: 1,
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 18
  },
  messages: {
    flexGrow: 1,
    gap: 12,
    paddingVertical: 18
  },
  messageBubble: {
    borderRadius: 14,
    maxWidth: "80%",
    paddingHorizontal: 16,
    paddingVertical: 10
  },
  myMessage: {
    alignSelf: "flex-end",
    backgroundColor: palette.coral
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
    lineHeight: 20
  },
  myMessageText: {
    color: palette.paper
  },
  composer: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    paddingBottom: 16,
    paddingTop: 10
  },
  composerInput: {
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderRadius: 8,
    borderWidth: 1,
    color: palette.ink,
    flex: 1,
    fontSize: 15,
    minHeight: 48,
    paddingHorizontal: 14
  },
  sendButton: {
    alignItems: "center",
    backgroundColor: palette.ink,
    borderRadius: 8,
    height: 48,
    justifyContent: "center",
    width: 48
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
  safetyIntro: {
    color: palette.muted,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 24
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 52,
    borderRadius: 8,
    paddingHorizontal: 16,
    marginBottom: 12
  },
  blockBtn: {
    backgroundColor: "#ffe3e0",
    borderColor: "#ffa69e",
    borderWidth: 1
  },
  blockBtnText: {
    color: palette.coral,
    fontSize: 15,
    fontWeight: "800"
  },
  reportBtn: {
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderWidth: 1
  },
  reportBtnText: {
    color: palette.ink,
    fontSize: 15,
    fontWeight: "800"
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
  reasonOptionBtn: {
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 14
  },
  reasonOptionBtnSelected: {
    backgroundColor: palette.coral,
    borderColor: palette.coral
  },
  reasonOptionText: {
    color: palette.muted,
    fontSize: 13,
    fontWeight: "700"
  },
  reasonOptionTextSelected: {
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
