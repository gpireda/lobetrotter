import { ThemedText } from "@/components/themed-text";
import { Radius } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { StyleSheet, View } from "react-native";

export function RecordAudioSheetRecordingTag() {
  const theme = useTheme();

  return (
    <View
      accessibilityLabel="Recording"
      style={[styles.recordingTag, { backgroundColor: theme.pendingBg }]}
    >
      <View
        style={[styles.recordingDot, { backgroundColor: theme.pendingText }]}
      />
      <ThemedText themeColor="pendingText" style={styles.recordingLabel}>
        Recording
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  recordingTag: {
    height: 22,
    paddingHorizontal: 10,
    borderRadius: Radius.pill,
    borderCurve: "continuous",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  recordingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  recordingLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: 600,
  },
});
