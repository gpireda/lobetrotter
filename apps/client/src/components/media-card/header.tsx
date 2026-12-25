import { StyleSheet, Text, View } from "react-native";
import { SFSymbol, SymbolView } from "expo-symbols";

import { Radius, Space, type ThemeColor } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { Media, MediaStatus, MediaType } from "@/models/media";

type Theme = ReturnType<typeof useTheme>;

type MediaCardHeaderProps = Pick<Media, "status" | "title" | "type">;

type PillStyle = {
  backgroundColor: Theme[ThemeColor];
  color: Theme[ThemeColor];
};
export function MediaCardHeader({ status, title, type }: MediaCardHeaderProps) {
  const theme = useTheme();
  const pill = pillStyle(theme, status);

  return (
    <View style={styles.header}>
      <View
        accessible
        accessibilityLabel="Audio"
        style={[styles.iconBadge, { backgroundColor: theme.brandTint }]}
      >
        <SymbolView
          name={typeIcon[type]}
          tintColor={theme.brandLight}
          size={16}
        />
      </View>

      <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>
        {title}
      </Text>

      <View style={[styles.pill, { backgroundColor: pill.backgroundColor }]}>
        <Text style={[styles.pillLabel, { color: pill.color }]}>
          {statusLabel[status]}
        </Text>
      </View>
    </View>
  );
}

const typeIcon = {
  [MediaType.AUDIO]: "mic",
} as const satisfies Record<MediaType, SFSymbol>;

const statusLabel = {
  [MediaStatus.PENDING_SYNC]: "Pending Sync",
  [MediaStatus.DONE]: "Indexed",
  [MediaStatus.PENDING]: "Pending",
  [MediaStatus.ERROR]: "Error",
} as const satisfies Record<MediaStatus, string>;
function pillStyle(theme: Theme, status: MediaStatus) {
  const pillByStatus = {
    [MediaStatus.DONE]: {
      backgroundColor: theme.indexedBg,
      color: theme.indexedText,
    },
    [MediaStatus.PENDING]: {
      backgroundColor: theme.pendingBg,
      color: theme.pendingText,
    },
    [MediaStatus.PENDING_SYNC]: {
      backgroundColor: theme.pendingBg,
      color: theme.pendingText,
    },
    [MediaStatus.ERROR]: {
      backgroundColor: theme.elevated,
      color: theme.textMuted,
    },
  } as const satisfies Record<MediaStatus, PillStyle>;

  return pillByStatus[status];
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Space.chipGap,
  },
  iconBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600",
    letterSpacing: -0.1,
  },
  pill: {
    height: 22,
    paddingHorizontal: 10,
    borderRadius: Radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  pillLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600",
  },
});
