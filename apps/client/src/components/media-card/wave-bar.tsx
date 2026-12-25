import { StyleSheet, Text, View } from "react-native";

import { Space } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { Media } from "@/models/media";

const WAVEFORM_BARS = [
  10, 16, 12, 18, 10, 14, 8, 16, 12, 20, 14, 10, 16, 12, 8, 14,
];

type WaveBarProps = Pick<Media, "duration" | "meta" | "timestamp">;

export function WaveBar({ duration, meta, timestamp }: WaveBarProps) {
  const theme = useTheme();
  const clock = timestamp.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  const spoken = duration ?? clock;

  return (
    <View accessible accessibilityLabel={`Waveform, ${spoken}`}>
      <View style={[styles.waveform, { backgroundColor: theme.canvas }]}>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={styles.bars}
        >
          {WAVEFORM_BARS.map((height, index) => (
            <View
              key={index}
              style={[
                styles.bar,
                {
                  height,
                  backgroundColor:
                    index < 6 ? theme.waveformPlayed : theme.waveformUnplayed,
                },
              ]}
            />
          ))}
        </View>

        <Text style={[styles.meta, { color: theme.textMuted }]}>{spoken}</Text>
      </View>

      {meta && (
        <Text style={[styles.meta, { color: theme.textMuted }]}>{meta}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  waveform: {
    minHeight: 24,
    borderRadius: 6,
    borderCurve: "continuous",
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: Space.chipGap,
  },
  bars: {
    flex: 1,
    height: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  bar: {
    width: 3,
    borderRadius: 1.5,
  },
  meta: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "500",
    letterSpacing: 0.2,
  },
});
