import { StyleSheet, Text, View } from "react-native";

import { Radius, Space } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { Media, MediaStatus, MediaType } from "@/models/media";

import { WaveBar } from "@/components/media-card/wave-bar";
import { Tags } from "@/components/media-card/tags";
import { MediaCardHeader } from "@/components/media-card/header";

type MediaCardProps = Omit<Media, "id" | "remoteId" | "uri" | "url">;

export default function MediaCard({
  duration,
  meta,
  status,
  tags,
  timestamp,
  title,
  transcription,
  type,
}: MediaCardProps) {
  const theme = useTheme();
  const pending =
    status === MediaStatus.PENDING || status === MediaStatus.PENDING_SYNC;
  const borderColor = pending ? theme.pendingText : theme.borderSubtle;

  return (
    <View
      accessibilityLabel={title}
      style={[
        styles.card,
        {
          backgroundColor: theme.card,
          borderColor,
        },
      ]}
    >
      <MediaCardHeader status={status} title={title} type={type} />

      {type === MediaType.AUDIO && (
        <WaveBar duration={duration} meta={meta} timestamp={timestamp} />
      )}

      {transcription && (
        <Text
          style={[styles.body, { color: theme.textSecondary }]}
          numberOfLines={2}
        >
          {transcription}
        </Text>
      )}

      <Tags tags={tags} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignSelf: "stretch",
    borderWidth: 1,
    borderRadius: Radius.card,
    borderCurve: "continuous",
    padding: Space.cardPadding,
    gap: Space.chipGap,
  },
  body: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "400",
  },
});
