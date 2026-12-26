import { useTheme } from "@/hooks/use-theme";
import { StyleSheet, View } from "react-native";

const METERING_FLOOR_DB = -60;
const METERING_CEILING_DB = 0;
const BAR_MIN_HEIGHT = 8;
const BAR_RANGE = 28;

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
      {levels.map((metering, index) => (
        <View
          key={index}
          style={[
            styles.waveBar,
            {
              height: meteringBarHeight(metering),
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

function meteringBarHeight(metering: number) {
  const clamped = Math.max(
    METERING_FLOOR_DB,
    Math.min(METERING_CEILING_DB, metering),
  );
  const level =
    (clamped - METERING_FLOOR_DB) / (METERING_CEILING_DB - METERING_FLOOR_DB);

  return BAR_MIN_HEIGHT + level * BAR_RANGE;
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
