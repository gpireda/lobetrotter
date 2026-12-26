import { RecordAudioSheetActions } from "@/components/record-audio-sheet/actions";
import { RecordAudioSheetRecordingTag } from "@/components/record-audio-sheet/recording-tag";
import { RecordAudioSheetTitle } from "@/components/record-audio-sheet/title";
import { RecordAudioSheetWaveform } from "@/components/record-audio-sheet/waveform";
import { ThemedText } from "@/components/themed-text";
import { Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { BottomSheet, RNHostView } from "@expo/ui";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export type RecordAudioSheetProps = {
  canSave: boolean;
  defaultTitle: string;
  error: string | null;
  isPlaying: boolean;
  isPresented: boolean;
  isRecording: boolean;
  isReviewing: boolean;
  levels: number[];
  onBackdropPress: () => void;
  onCancel: () => void;
  onSave: () => void;
  onTitleChange: (title: string) => void;
  onTogglePlayback: () => void;
  onToggleRecording: () => void;
  tickLabel: string;
  title: string;
};

export default function RecordAudioSheet({
  canSave,
  defaultTitle,
  error,
  isPlaying,
  isPresented,
  isRecording,
  isReviewing,
  levels,
  onBackdropPress,
  onCancel,
  onSave,
  onTitleChange,
  onTogglePlayback,
  onToggleRecording,
  tickLabel,
  title,
}: RecordAudioSheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <BottomSheet
      isPresented={isPresented}
      onDismiss={onBackdropPress}
      showDragIndicator
      containerColor={theme.card}
      contentPadding={0}
    >
      <RNHostView matchContents={{ vertical: true }}>
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.card,
              paddingBottom: Spacing.three + insets.bottom,
            },
          ]}
        >
          <View style={styles.titleRow}>
            <RecordAudioSheetTitle
              defaultTitle={defaultTitle}
              isRecording={isRecording}
              onTitleChange={onTitleChange}
              title={title}
            />

            {isRecording && <RecordAudioSheetRecordingTag />}
          </View>

          <RecordAudioSheetWaveform isReviewing={isReviewing} levels={levels} />

          <ThemedText style={styles.tick}>{tickLabel}</ThemedText>

          {error && (
            <ThemedText themeColor="pendingText" style={styles.error}>
              {error}
            </ThemedText>
          )}

          <RecordAudioSheetActions
            canSave={canSave}
            isPlaying={isPlaying}
            isRecording={isRecording}
            isReviewing={isReviewing}
            onCancel={onCancel}
            onSave={onSave}
            onTogglePlayback={onTogglePlayback}
            onToggleRecording={onToggleRecording}
          />
        </View>
      </RNHostView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sheet: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    gap: 16,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: Spacing.two,
  },
  tick: {
    fontWeight: 700,
    fontSize: 32,
    lineHeight: 40,
  },
  error: {
    fontSize: 14,
    lineHeight: 20,
  },
});
