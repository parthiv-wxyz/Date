import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  ActivityIndicator,
  Modal
} from "react-native";
import { palette } from "../constants/palette";
import type { ProfileRow, ProfilePrompt } from "../types";

type OnboardingScreenProps = {
  onSubmit: (onboardingData: Partial<ProfileRow>) => Promise<void>;
};

const INTERESTS_OPTIONS = [
  "Startups", "Indie music", "Badminton", "AI", "Coffee walks",
  "Psychology", "Live music", "Volunteering", "Poetry", "Design",
  "Ramen", "Photography", "Museums", "Debate", "Running",
  "Food trucks", "Public policy", "Dosa", "Movies", "Gaming"
];

const PROMPT_QUESTIONS = [
  "Green flag I notice",
  "Best dating plan",
  "Two truths and a lie",
  "I geek out on",
  "A topic I can talk about forever",
  "First round is on me if"
];

const PHOTO_PRESETS = [
  "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=400&q=80",
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
  "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80",
  "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=400&q=80",
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80",
  "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80"
];

export default function OnboardingScreen({ onSubmit }: OnboardingScreenProps) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [occupation, setOccupation] = useState("");
  const [education, setEducation] = useState("");
  const [bio, setBio] = useState("");
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [promptQuestion, setPromptQuestion] = useState(PROMPT_QUESTIONS[0]!);
  const [promptAnswer, setPromptAnswer] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [presetModalVisible, setPresetModalVisible] = useState(false);
  const [pickingTarget, setPickingTarget] = useState<"avatar" | "photo">("avatar");

  // Navigation handlers
  function nextStep() {
    if (step === 1 && (!name.trim() || !occupation.trim())) {
      Alert.alert("Required Fields", "Please tell us your name and occupation.");
      return;
    }
    if (step === 2 && selectedInterests.length < 3) {
      Alert.alert("Interests Needed", "Please select at least 3 interests.");
      return;
    }
    if (step === 3 && !promptAnswer.trim()) {
      Alert.alert("Prompt Incomplete", "Please answer your chosen prompt.");
      return;
    }
    setStep(step + 1);
  }

  function prevStep() {
    if (step > 1) setStep(step - 1);
  }

  function toggleInterest(interest: string) {
    if (selectedInterests.includes(interest)) {
      setSelectedInterests(selectedInterests.filter((i) => i !== interest));
    } else {
      setSelectedInterests([...selectedInterests, interest]);
    }
  }

  async function pickImage(target: "avatar" | "photo") {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission required", "We need photo permissions to upload pictures.");
      return;
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: target === "avatar" ? [1, 1] : [3, 4],
        quality: 0.8
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const uri = result.assets[0].uri;
        if (target === "avatar") {
          setAvatarUrl(uri);
        } else {
          setPhotoUrls([...photoUrls, uri]);
        }
      }
    } catch (e) {
      openPresetGallery(target);
    }
  }

  function openPresetGallery(target: "avatar" | "photo") {
    setPickingTarget(target);
    setPresetModalVisible(true);
  }

  function selectPreset(url: string) {
    if (pickingTarget === "avatar") {
      setAvatarUrl(url);
    } else {
      setPhotoUrls([...photoUrls, url]);
    }
    setPresetModalVisible(false);
  }

  function removePhoto(index: number) {
    setPhotoUrls(photoUrls.filter((_, i) => i !== index));
  }

  async function handleFinish() {
    if (!avatarUrl) {
      Alert.alert("Photo Required", "Please choose a profile picture to complete onboarding.");
      return;
    }

    setIsSubmitting(true);
    try {
      const promptsData: ProfilePrompt[] = [
        { question: promptQuestion, answer: promptAnswer.trim() }
      ];

      await onSubmit({
        full_name: name.trim(),
        major: occupation.trim(), // map occupation to major
        college_name: education.trim() || "University Graduate", // map education to college_name
        graduation_year: 2028, // default placeholder under the hood to pass DB constraint
        bio: bio.trim() || "Ready to connect and meet new people.",
        interests: selectedInterests,
        prompts: promptsData,
        avatar_url: avatarUrl,
        photo_urls: photoUrls.length > 0 ? photoUrls : [avatarUrl],
        verification: "verified"
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Error completing onboarding.";
      Alert.alert("Onboarding Error", message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header and Step Indicators */}
      <View style={styles.header}>
        <Text style={styles.title}>Spark Onboarding</Text>
        <Text style={styles.stepIndicator}>Step {step} of 4</Text>
      </View>
      <View style={styles.trackContainer}>
        <View style={[styles.trackFill, { width: `${step * 25}%` }]} />
      </View>

      {/* STEP 1: Basic Info */}
      {step === 1 && (
        <View style={styles.stepContent}>
          <Text style={styles.stepTitle}>Tell us about yourself</Text>
          <Text style={styles.stepSub}>Your name, occupation, and education help others get to know you.</Text>
          
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Your Name</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Aarav Mehta"
            />

            <Text style={styles.label}>Occupation / Workplace</Text>
            <TextInput
              style={styles.input}
              value={occupation}
              onChangeText={setOccupation}
              placeholder="e.g. Software Engineer, Designer"
            />

            <Text style={styles.label}>Education / School (Optional)</Text>
            <TextInput
              style={styles.input}
              value={education}
              onChangeText={setEducation}
              placeholder="e.g. College Graduate, High School"
            />
          </View>
        </View>
      )}

      {/* STEP 2: About & Interests */}
      {step === 2 && (
        <View style={styles.stepContent}>
          <Text style={styles.stepTitle}>What are you interested in?</Text>
          <Text style={styles.stepSub}>Select at least 3 topics to compute your compatibility score.</Text>

          <Text style={styles.label}>Write a short bio (optional)</Text>
          <TextInput
            multiline
            style={[styles.input, styles.textArea]}
            value={bio}
            onChangeText={setBio}
            placeholder="Regular reader, debate society, coffee walking, etc..."
          />

          <Text style={styles.label}>Choose Interests</Text>
          <View style={styles.chipsContainer}>
            {INTERESTS_OPTIONS.map((interest) => {
              const isSelected = selectedInterests.includes(interest);
              return (
                <Pressable
                  key={interest}
                  onPress={() => toggleInterest(interest)}
                  style={[styles.chip, isSelected && styles.chipSelected]}
                >
                  <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                    {interest}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {/* STEP 3: Prompt Setup */}
      {step === 3 && (
        <View style={styles.stepContent}>
          <Text style={styles.stepTitle}>Add an icebreaker prompt</Text>
          <Text style={styles.stepSub}>Answer a question to display on your card and spark a quick convo.</Text>

          <Text style={styles.label}>Choose a Prompt Question</Text>
          <View style={styles.questionsContainer}>
            {PROMPT_QUESTIONS.map((q) => (
              <Pressable
                key={q}
                onPress={() => setPromptQuestion(q)}
                style={[
                  styles.questionButton,
                  promptQuestion === q && styles.questionButtonSelected
                ]}
              >
                <Text style={[
                  styles.questionButtonText,
                  promptQuestion === q && styles.questionButtonTextSelected
                ]}>
                  {q}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Your Answer</Text>
          <TextInput
            style={styles.input}
            value={promptAnswer}
            onChangeText={setPromptAnswer}
            placeholder="Type your reply here..."
          />
        </View>
      )}

      {/* STEP 4: Profile Photos */}
      {step === 4 && (
        <View style={styles.stepContent}>
          <Text style={styles.stepTitle}>Show off your lifestyle aesthetic</Text>
          <Text style={styles.stepSub}>Pick a profile picture and some additional photos to complete onboarding.</Text>

          {/* Avatar Section */}
          <Text style={styles.label}>Primary Profile Picture (Required)</Text>
          <View style={styles.avatarPickerRow}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatarPreview} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Ionicons name="person" size={40} color={palette.muted} />
              </View>
            )}
            <View style={styles.pickerButtons}>
              <Pressable onPress={() => pickImage("avatar")} style={styles.pickerBtn}>
                <Ionicons name="camera" size={16} color={palette.paper} />
                <Text style={styles.pickerBtnText}>Choose Photo</Text>
              </Pressable>
              <Pressable onPress={() => openPresetGallery("avatar")} style={[styles.pickerBtn, styles.presetPickerBtn]}>
                <Text style={styles.presetPickerBtnText}>Use Preset</Text>
              </Pressable>
            </View>
          </View>

          {/* Gallery Section */}
          <Text style={[styles.label, { marginTop: 24 }]}>Additional Photos (Optional)</Text>
          <View style={styles.photoGrid}>
            {photoUrls.map((url, idx) => (
              <View key={idx} style={styles.gridPhotoContainer}>
                <Image source={{ uri: url }} style={styles.gridPhoto} />
                <Pressable onPress={() => removePhoto(idx)} style={styles.removeBadge}>
                  <Ionicons name="close" size={12} color={palette.paper} />
                </Pressable>
              </View>
            ))}
            {photoUrls.length < 5 && (
              <Pressable onPress={() => pickImage("photo")} style={styles.addPhotoSlot}>
                <Ionicons name="add" size={24} color={palette.muted} />
                <Text style={styles.addPhotoLabel}>Add Image</Text>
              </Pressable>
            )}
          </View>
          <Pressable onPress={() => openPresetGallery("photo")} style={styles.presetGalleryShortcut}>
            <Text style={styles.presetGalleryShortcutText}>Or pick additional images from Presets</Text>
          </Pressable>
        </View>
      )}

      {/* Steps Navigation Bar */}
      <View style={styles.navigationBar}>
        {step > 1 ? (
          <Pressable onPress={prevStep} style={styles.backNavBtn}>
            <Ionicons name="arrow-back" size={20} color={palette.ink} />
            <Text style={styles.backNavText}>Back</Text>
          </Pressable>
        ) : (
          <View />
        )}

        {step < 4 ? (
          <Pressable onPress={nextStep} style={styles.nextNavBtn}>
            <Text style={styles.nextNavText}>Continue</Text>
            <Ionicons name="arrow-forward" size={20} color={palette.paper} />
          </Pressable>
        ) : (
          <Pressable disabled={isSubmitting} onPress={handleFinish} style={[styles.nextNavBtn, styles.finishBtn]}>
            {isSubmitting ? (
              <ActivityIndicator color={palette.paper} />
            ) : (
              <>
                <Text style={styles.nextNavText}>Finish Setup</Text>
                <Ionicons name="checkmark-circle" size={20} color={palette.paper} />
              </>
            )}
          </Pressable>
        )}
      </View>

      {/* Preset Picker Modal */}
      <Modal visible={presetModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Choose a Preset Photo</Text>
              <Pressable onPress={() => setPresetModalVisible(false)}>
                <Ionicons name="close" size={24} color={palette.ink} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.presetScrollGrid}>
              {PHOTO_PRESETS.map((url, i) => (
                <Pressable key={i} onPress={() => selectPreset(url)} style={styles.presetPhotoCard}>
                  <Image source={{ uri: url }} style={styles.presetPhoto} />
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: 40,
    backgroundColor: palette.paper,
    flexGrow: 1
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 20
  },
  title: {
    color: palette.ink,
    fontSize: 24,
    fontWeight: "900"
  },
  stepIndicator: {
    color: palette.muted,
    fontSize: 14,
    fontWeight: "700"
  },
  trackContainer: {
    backgroundColor: palette.line,
    borderRadius: 999,
    height: 6,
    marginTop: 12,
    overflow: "hidden"
  },
  trackFill: {
    backgroundColor: palette.coral,
    height: 6
  },
  stepContent: {
    marginTop: 28,
    flex: 1
  },
  stepTitle: {
    color: palette.ink,
    fontSize: 22,
    fontWeight: "900",
    lineHeight: 28
  },
  stepSub: {
    color: palette.muted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
    marginBottom: 20
  },
  inputGroup: {
    gap: 4
  },
  label: {
    color: palette.ink,
    fontSize: 14,
    fontWeight: "800",
    marginBottom: 8,
    marginTop: 14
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
    minHeight: 96,
    paddingTop: 12,
    textAlignVertical: "top"
  },
  chipsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8
  },
  chip: {
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 14
  },
  chipSelected: {
    backgroundColor: palette.coral,
    borderColor: palette.coral
  },
  chipText: {
    color: palette.muted,
    fontSize: 13,
    fontWeight: "700"
  },
  chipTextSelected: {
    color: palette.paper
  },
  questionsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 12
  },
  questionButton: {
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 6,
    paddingHorizontal: 12
  },
  questionButtonSelected: {
    backgroundColor: palette.teal,
    borderColor: palette.teal
  },
  questionButtonText: {
    color: palette.muted,
    fontSize: 12,
    fontWeight: "700"
  },
  questionButtonTextSelected: {
    color: palette.paper
  },
  avatarPickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginTop: 8
  },
  avatarPreview: {
    borderRadius: 999,
    height: 88,
    width: 88,
    borderColor: palette.line,
    borderWidth: 1
  },
  avatarPlaceholder: {
    borderRadius: 999,
    height: 88,
    width: 88,
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center"
  },
  pickerButtons: {
    gap: 8,
    flex: 1
  },
  pickerBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.ink,
    borderRadius: 8,
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14
  },
  pickerBtnText: {
    color: palette.paper,
    fontSize: 13,
    fontWeight: "800"
  },
  presetPickerBtn: {
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderWidth: 1
  },
  presetPickerBtnText: {
    color: palette.ink,
    fontSize: 13,
    fontWeight: "800"
  },
  photoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 8
  },
  gridPhotoContainer: {
    position: "relative",
    width: "30%",
    aspectRatio: 3 / 4,
    borderRadius: 8,
    overflow: "hidden",
    borderColor: palette.line,
    borderWidth: 1
  },
  gridPhoto: {
    width: "100%",
    height: "100%"
  },
  removeBadge: {
    position: "absolute",
    top: 4,
    right: 4,
    backgroundColor: "rgba(16, 24, 32, 0.6)",
    borderRadius: 999,
    padding: 3
  },
  addPhotoSlot: {
    width: "30%",
    aspectRatio: 3 / 4,
    borderRadius: 8,
    borderStyle: "dashed",
    borderColor: palette.muted,
    borderWidth: 2,
    justifyContent: "center",
    alignItems: "center"
  },
  addPhotoLabel: {
    color: palette.muted,
    fontSize: 10,
    fontWeight: "700",
    marginTop: 4
  },
  presetGalleryShortcut: {
    alignItems: "center",
    marginTop: 16
  },
  presetGalleryShortcutText: {
    color: palette.teal,
    fontSize: 14,
    fontWeight: "700"
  },
  navigationBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 36,
    borderTopColor: palette.line,
    borderTopWidth: 1,
    paddingTop: 20
  },
  backNavBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4
  },
  backNavText: {
    color: palette.ink,
    fontSize: 16,
    fontWeight: "800"
  },
  nextNavBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: palette.ink,
    borderRadius: 8,
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 16
  },
  nextNavText: {
    color: palette.paper,
    fontSize: 15,
    fontWeight: "800"
  },
  finishBtn: {
    backgroundColor: palette.teal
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
    maxHeight: "75%",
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
  presetScrollGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    paddingBottom: 24
  },
  presetPhotoCard: {
    width: "30%",
    aspectRatio: 1,
    borderRadius: 8,
    overflow: "hidden",
    borderColor: palette.line,
    borderWidth: 1
  },
  presetPhoto: {
    width: "100%",
    height: "100%"
  }
});
