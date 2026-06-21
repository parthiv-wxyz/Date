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
import SafetyItem from "../components/SafetyItem";
import { palette } from "../constants/palette";
import type { ProfileRow, ProfilePrompt } from "../types";

type ProfileScreenProps = {
  profile: Partial<ProfileRow>;
  onSave: (updatedProfile: Partial<ProfileRow>) => Promise<void>;
  onLogout: () => void;
};

const AVAILABLE_INTERESTS = [
  "Startups", "Indie music", "Badminton", "AI", "Coffee walks",
  "Psychology", "Live music", "Volunteering", "Poetry", "Design",
  "Ramen", "Photography", "Museums", "Debate", "Running",
  "Food trucks", "Public policy", "Dosa", "Movies", "Gaming"
];

const AVAILABLE_QUESTIONS = [
  "Green flag I notice",
  "Best campus plan",
  "Two truths and a lie",
  "I geek out on",
  "A topic I can talk about forever",
  "First round is on me if"
];

const PRESET_PHOTOS = [
  "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=400&q=80",
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
  "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80",
  "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=400&q=80",
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80",
  "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80"
];

export default function ProfileScreen({ profile, onSave, onLogout }: ProfileScreenProps) {
  const [name, setName] = useState(profile.full_name || "");
  const [bio, setBio] = useState(profile.bio || "");
  const [major, setMajor] = useState(profile.major || "");
  const [gradYear, setGradYear] = useState(String(profile.graduation_year || 2027));
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url || PRESET_PHOTOS[0]);
  const [photoUrls, setPhotoUrls] = useState<string[]>(profile.photo_urls || []);
  const [interests, setInterests] = useState<string[]>(profile.interests || []);
  const [prompts, setPrompts] = useState<ProfilePrompt[]>(profile.prompts || []);
  
  const [isSaving, setIsSaving] = useState(false);
  const [presetModalVisible, setPresetModalVisible] = useState(false);
  const [pickingTarget, setPickingTarget] = useState<"avatar" | "photo">("avatar");

  // Manage Interests
  function toggleInterest(interest: string) {
    if (interests.includes(interest)) {
      setInterests(interests.filter((i) => i !== interest));
    } else {
      setInterests([...interests, interest]);
    }
  }

  // Manage Prompts
  function updatePromptQuestion(index: number, question: string) {
    const next = [...prompts];
    if (!next[index]) {
      next[index] = { question, answer: "" };
    } else {
      next[index]!.question = question;
    }
    setPrompts(next);
  }

  function updatePromptAnswer(index: number, answer: string) {
    const next = [...prompts];
    if (!next[index]) {
      next[index] = { question: AVAILABLE_QUESTIONS[0]!, answer };
    } else {
      next[index]!.answer = answer;
    }
    setPrompts(next);
  }

  function addPrompt() {
    if (prompts.length < 3) {
      setPrompts([...prompts, { question: AVAILABLE_QUESTIONS[prompts.length] || AVAILABLE_QUESTIONS[0]!, answer: "" }]);
    }
  }

  function removePrompt(index: number) {
    setPrompts(prompts.filter((_, i) => i !== index));
  }

  // Image Picking
  async function pickImage(target: "avatar" | "photo") {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission required", "We need access to your photos to upload profile pictures.");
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
    } catch (error) {
      Alert.alert("Error picking image", "Could not load image library. Opening preset selection gallery.");
      openPresetGallery(target);
    }
  }

  function openPresetGallery(target: "avatar" | "photo") {
    setPickingTarget(target);
    setPresetModalVisible(true);
  }

  function selectPresetImage(url: string) {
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

  async function handleSave() {
    if (!name.trim() || !major.trim()) {
      Alert.alert("Required Fields", "Name and Major are required.");
      return;
    }

    setIsSaving(true);
    try {
      await onSave({
        full_name: name.trim(),
        bio: bio.trim(),
        major: major.trim(),
        graduation_year: Number(gradYear) || 2027,
        avatar_url: avatarUrl,
        photo_urls: photoUrls,
        interests,
        prompts
      });
      Alert.alert("Success", "Profile updated successfully!");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not save profile.";
      Alert.alert("Save Failed", message);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.profileScreen} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.screenTitle}>Edit Profile</Text>
        <Pressable onPress={onLogout} style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={20} color={palette.coral} />
          <Text style={styles.logoutText}>Logout</Text>
        </Pressable>
      </View>
      <Text style={styles.subtle}>Keep it authentic. Better details mean better matches.</Text>

      {/* Avatar Section */}
      <View style={styles.avatarSection}>
        <Image source={{ uri: avatarUrl }} style={styles.avatarLarge} />
        <View style={styles.avatarButtons}>
          <Pressable onPress={() => pickImage("avatar")} style={styles.avatarBtn}>
            <Ionicons name="camera" size={16} color={palette.paper} />
            <Text style={styles.avatarBtnText}>Choose Photo</Text>
          </Pressable>
          <Pressable onPress={() => openPresetGallery("avatar")} style={[styles.avatarBtn, styles.presetBtn]}>
            <Ionicons name="images" size={16} color={palette.ink} />
            <Text style={styles.presetBtnText}>Presets</Text>
          </Pressable>
        </View>
      </View>

      {/* Profile Details */}
      <View style={styles.profilePanel}>
        <Text style={styles.label}>Full Name</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Your Name" />
        
        <Text style={styles.label}>Major</Text>
        <TextInput style={styles.input} value={major} onChangeText={setMajor} placeholder="e.g. Computer Science" />
        
        <Text style={styles.label}>Graduation Year</Text>
        <TextInput 
          style={styles.input} 
          value={gradYear} 
          onChangeText={setGradYear} 
          keyboardType="number-pad" 
          placeholder="2027" 
        />
        
        <Text style={styles.label}>Bio</Text>
        <TextInput
          multiline
          style={[styles.input, styles.textArea]}
          value={bio}
          onChangeText={setBio}
          placeholder="Tell other students about yourself..."
        />
      </View>

      {/* Photo Gallery Grid */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Your Photos ({photoUrls.length}/6)</Text>
          <View style={styles.photoAddButtons}>
            <Pressable onPress={() => pickImage("photo")} style={styles.addPhotoBtn}>
              <Ionicons name="add" size={16} color={palette.paper} />
              <Text style={styles.addPhotoText}>Add Photo</Text>
            </Pressable>
            <Pressable onPress={() => openPresetGallery("photo")} style={[styles.addPhotoBtn, styles.presetPhotoBtn]}>
              <Text style={styles.presetPhotoText}>Presets</Text>
            </Pressable>
          </View>
        </View>
        
        <View style={styles.photoGrid}>
          {photoUrls.map((url, index) => (
            <View key={index} style={styles.gridPhotoContainer}>
              <Image source={{ uri: url }} style={styles.gridPhoto} />
              <Pressable onPress={() => removePhoto(index)} style={styles.removePhotoBadge}>
                <Ionicons name="close" size={14} color={palette.paper} />
              </Pressable>
            </View>
          ))}
          {photoUrls.length === 0 && (
            <Text style={styles.emptyGalleryText}>No additional photos. Add some to show off your campus life!</Text>
          )}
        </View>
      </View>

      {/* Prompts Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Profile Prompts ({prompts.length}/3)</Text>
          {prompts.length < 3 && (
            <Pressable onPress={addPrompt} style={styles.addPromptBtn}>
              <Ionicons name="add" size={16} color={palette.teal} />
              <Text style={styles.addPromptText}>Add Prompt</Text>
            </Pressable>
          )}
        </View>

        {prompts.map((prompt, index) => (
          <View key={index} style={styles.promptContainer}>
            <View style={styles.promptHeader}>
              <Text style={styles.promptLabel}>Prompt {index + 1}</Text>
              <Pressable onPress={() => removePrompt(index)}>
                <Ionicons name="trash-outline" size={18} color={palette.coral} />
              </Pressable>
            </View>
            
            <View style={styles.questionSelector}>
              {AVAILABLE_QUESTIONS.map((q) => (
                <Pressable
                  key={q}
                  onPress={() => updatePromptQuestion(index, q)}
                  style={[
                    styles.questionOption,
                    prompt.question === q && styles.questionOptionSelected
                  ]}
                >
                  <Text style={[
                    styles.questionOptionText,
                    prompt.question === q && styles.questionOptionTextSelected
                  ]}>
                    {q}
                  </Text>
                </Pressable>
              ))}
            </View>

            <TextInput
              style={styles.promptInput}
              value={prompt.answer}
              onChangeText={(text) => updatePromptAnswer(index, text)}
              placeholder="Type your witty response..."
            />
          </View>
        ))}
      </View>

      {/* Interests Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Your Interests</Text>
        <Text style={styles.sectionSubtle}>Select topics you want to talk about</Text>
        <View style={styles.interestChips}>
          {AVAILABLE_INTERESTS.map((interest) => {
            const isSelected = interests.includes(interest);
            return (
              <Pressable
                key={interest}
                onPress={() => toggleInterest(interest)}
                style={[styles.interestChip, isSelected && styles.interestChipSelected]}
              >
                <Text style={[styles.interestChipText, isSelected && styles.interestChipTextSelected]}>
                  {interest}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Save Button */}
      <Pressable disabled={isSaving} onPress={handleSave} style={[styles.saveBtn, isSaving && styles.btnDisabled]}>
        {isSaving ? (
          <ActivityIndicator color={palette.paper} />
        ) : (
          <>
            <Ionicons name="checkmark" size={22} color={palette.paper} />
            <Text style={styles.saveBtnText}>Save Profile Changes</Text>
          </>
        )}
      </Pressable>

      {/* Safety item display */}
      <View style={styles.safetyGrid}>
        <SafetyItem icon="school" label="College-only discovery" />
        <SafetyItem icon="camera" label="Photo verification" />
        <SafetyItem icon="flag" label="Report and block" />
        <SafetyItem icon="eye-off" label="Pause visibility" />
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
            <ScrollView contentContainerStyle={styles.presetGrid}>
              {PRESET_PHOTOS.map((url, i) => (
                <Pressable key={i} onPress={() => selectPresetImage(url)} style={styles.presetPhotoOption}>
                  <Image source={{ uri: url }} style={styles.presetImage} />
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
  profileScreen: {
    paddingBottom: 120,
    backgroundColor: palette.paper
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 16
  },
  screenTitle: {
    color: palette.ink,
    fontSize: 28,
    fontWeight: "900"
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderColor: palette.line,
    borderWidth: 1,
    backgroundColor: "#ffffff"
  },
  logoutText: {
    color: palette.coral,
    fontSize: 14,
    fontWeight: "700"
  },
  subtle: {
    color: palette.muted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4
  },
  avatarSection: {
    alignItems: "center",
    marginTop: 24,
    gap: 12
  },
  avatarLarge: {
    borderRadius: 999,
    height: 120,
    width: 120,
    borderColor: palette.line,
    borderWidth: 2
  },
  avatarButtons: {
    flexDirection: "row",
    gap: 12
  },
  avatarBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: palette.ink,
    borderRadius: 8,
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14
  },
  avatarBtnText: {
    color: palette.paper,
    fontSize: 13,
    fontWeight: "800"
  },
  presetBtn: {
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderWidth: 1
  },
  presetBtnText: {
    color: palette.ink,
    fontSize: 13,
    fontWeight: "800"
  },
  profilePanel: {
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 24,
    padding: 16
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
  section: {
    marginTop: 28
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12
  },
  sectionTitle: {
    color: palette.ink,
    fontSize: 17,
    fontWeight: "900"
  },
  sectionSubtle: {
    color: palette.muted,
    fontSize: 13,
    marginTop: -8,
    marginBottom: 12
  },
  photoAddButtons: {
    flexDirection: "row",
    gap: 8
  },
  addPhotoBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: palette.teal,
    borderRadius: 8,
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 10
  },
  addPhotoText: {
    color: palette.paper,
    fontSize: 12,
    fontWeight: "800"
  },
  presetPhotoBtn: {
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderWidth: 1
  },
  presetPhotoText: {
    color: palette.ink,
    fontSize: 12,
    fontWeight: "800"
  },
  photoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12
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
  removePhotoBadge: {
    position: "absolute",
    top: 4,
    right: 4,
    backgroundColor: "rgba(16, 24, 32, 0.6)",
    borderRadius: 999,
    padding: 4
  },
  emptyGalleryText: {
    color: palette.muted,
    fontSize: 13,
    fontStyle: "italic",
    paddingVertical: 8
  },
  addPromptBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4
  },
  addPromptText: {
    color: palette.teal,
    fontSize: 13,
    fontWeight: "800"
  },
  promptContainer: {
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 16,
    padding: 16
  },
  promptHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12
  },
  promptLabel: {
    color: palette.ink,
    fontSize: 14,
    fontWeight: "900"
  },
  questionSelector: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 12
  },
  questionOption: {
    backgroundColor: palette.paper,
    borderColor: palette.line,
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 12
  },
  questionOptionSelected: {
    backgroundColor: palette.teal,
    borderColor: palette.teal
  },
  questionOptionText: {
    color: palette.muted,
    fontSize: 12,
    fontWeight: "700"
  },
  questionOptionTextSelected: {
    color: palette.paper
  },
  promptInput: {
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderRadius: 8,
    borderWidth: 1,
    color: palette.ink,
    fontSize: 16,
    fontWeight: "800",
    minHeight: 48,
    paddingHorizontal: 14
  },
  interestChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  interestChip: {
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 14
  },
  interestChipSelected: {
    backgroundColor: palette.coral,
    borderColor: palette.coral
  },
  interestChipText: {
    color: palette.muted,
    fontSize: 13,
    fontWeight: "700"
  },
  interestChipTextSelected: {
    color: palette.paper
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.ink,
    borderRadius: 8,
    gap: 8,
    marginTop: 32,
    minHeight: 56
  },
  saveBtnText: {
    color: palette.paper,
    fontSize: 16,
    fontWeight: "800"
  },
  btnDisabled: {
    opacity: 0.6
  },
  safetyGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 32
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
  presetGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    paddingBottom: 24
  },
  presetPhotoOption: {
    width: "30%",
    aspectRatio: 1,
    borderRadius: 8,
    overflow: "hidden",
    borderColor: palette.line,
    borderWidth: 1
  },
  presetImage: {
    width: "100%",
    height: "100%"
  }
});
