import { Radius, Space } from "@/constants/theme";
import { Media } from "@/models/media";
import { useTheme } from "@/hooks/use-theme";
import { StyleSheet, Text, View } from "react-native";

type TagsProps = Pick<Media, "tags">;

export function Tags({ tags }: TagsProps) {
  const theme = useTheme();

  if (tags.length <= 0) return null;

  return (
    <View style={styles.tags}>
      {tags.map((tag) => (
        <View
          key={tag}
          style={[styles.tag, { backgroundColor: theme.elevated }]}
        >
          <Text style={[styles.tagLabel, { color: theme.textMuted }]}>
            {tag}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Space.chipGap,
  },
  tag: {
    height: 20,
    paddingHorizontal: 10,
    borderRadius: Radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  tagLabel: {
    fontSize: 10,
    lineHeight: 14,
    fontWeight: "500",
  },
});
