import { useTheme } from "@/hooks/use-theme";
import { StyleSheet, View } from "react-native";

export type RecordAudioSheetWaveformProps = {
  isReviewing: boolean;
  levels: number[];
};

export function RecordAudioSheetWaveform({
  isReviewing,
  levels,
}: RecordAudioSheetWaveformProps) {
  const theme = useTheme();

  return (
    <View accessibilityLabel="Recording waveform" style={styles.waveform}>
      {levels.map((level, index) => (
        <View
          key={index}
          style={[
            styles.waveBar,
            {
              height: 8 + level * 28,
              backgroundColor: isReviewing
                ? theme.waveformPlayed
                : theme.waveformUnplayed,
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  waveform: {
    height: 36,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  waveBar: {
    width: 3,
    borderRadius: 1.5,
    borderCurve: "continuous",
  },
});
