import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text } from "react-native";
import { palette } from "../constants/palette";

type TabButtonProps = {
  active: boolean;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
};

export default function TabButton({ active, icon, label, onPress }: TabButtonProps) {
  return (
    <Pressable onPress={onPress} style={styles.tabButton}>
      <Ionicons name={icon} size={23} color={active ? palette.coral : palette.muted} />
      <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tabButton: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    paddingVertical: 8
  },
  tabLabel: {
    color: palette.muted,
    fontSize: 11,
    fontWeight: "700",
    marginTop: 4
  },
  tabLabelActive: {
    color: palette.coral
  }
});
