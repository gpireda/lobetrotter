import { ThemedText } from "@/components/themed-text";
import { Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, View } from "react-native";

export type RecordAudioSheetActionsProps = {
  canSave: boolean;
  isPlaying: boolean;
  isRecording: boolean;
  isReviewing: boolean;
  onCancel: () => void;
  onSave: () => void;
  onTogglePlayback: () => void;
  onToggleRecording: () => void;
};

export function RecordAudioSheetActions({
  canSave,
  isPlaying,
  isRecording,
  isReviewing,
  onCancel,
  onSave,
  onTogglePlayback,
  onToggleRecording,
}: RecordAudioSheetActionsProps) {
  const theme = useTheme();

  return (
    <View style={styles.actions}>
      <Pressable
        accessibilityLabel={isReviewing ? "Discard" : "Cancel"}
        onPress={onCancel}
        style={[styles.cancel, { backgroundColor: theme.elevated }]}
      >
        <ThemedText>{isReviewing ? "Discard" : "Cancel"}</ThemedText>
      </Pressable>

      {isReviewing && (
        <Pressable
          accessibilityLabel={isPlaying ? "Pause recording" : "Play recording"}
          onPress={onTogglePlayback}
          style={[styles.record, { backgroundColor: theme.brand }]}
        >
          <SymbolView
            name={{
              ios: isPlaying ? "pause.fill" : "play.fill",
              android: isPlaying ? "pause" : "play_arrow",
            }}
            tintColor={theme.onBrand}
            size={28}
          />
        </Pressable>
      )}

      {!isReviewing && (
        <Pressable
          accessibilityLabel={
            isRecording ? "Stop recording" : "Start recording"
          }
          onPress={onToggleRecording}
          style={[styles.record, { backgroundColor: theme.brand }]}
        >
          <SymbolView
            name={{
              ios: isRecording ? "stop.fill" : "mic.fill",
              android: isRecording ? "stop" : "mic",
            }}
            tintColor={theme.onBrand}
            size={28}
          />
        </Pressable>
      )}

      {isReviewing && (
        <Pressable
          accessibilityLabel="Save recording"
          disabled={!canSave}
          onPress={onSave}
          style={[
            styles.save,
            {
              backgroundColor: theme.brand,
              opacity: canSave ? 1 : 0.4,
            },
          ]}
        >
          <ThemedText style={{ color: theme.onBrand }}>Save</ThemedText>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
  },
  cancel: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.pill,
    borderCurve: "continuous",
  },
  save: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.pill,
    borderCurve: "continuous",
  },
  record: {
    width: Spacing.six,
    height: Spacing.six,
    borderRadius: Spacing.five,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
  },
});
