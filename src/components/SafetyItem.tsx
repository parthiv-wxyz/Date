import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { palette } from "../constants/palette";

type SafetyItemProps = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
};

export default function SafetyItem({ icon, label }: SafetyItemProps) {
  return (
    <View style={styles.safetyItem}>
      <Ionicons name={icon} size={21} color={palette.teal} />
      <Text style={styles.safetyText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safetyItem: {
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    flexDirection: "row",
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 14
  },
  safetyText: {
    color: palette.ink,
    fontSize: 14,
    fontWeight: "700"
  }
});
