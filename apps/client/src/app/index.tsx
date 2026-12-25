import { ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { BottomTabInset, Space } from "@/constants/theme";
import { useMediaList } from "@/view-models/use-media-list";
import MediaCard from "@/components/media-card";

export default function HomeScreen() {
  const { media, isLoaded, isEmpty } = useMediaList();

  return (
    <ThemedView type="canvas" style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ThemedText accessibilityRole="header" type="subtitle">
          Field Notes
        </ThemedText>

        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.feed}
        >
          {isLoaded && isEmpty && (
            <ThemedText themeColor="textMuted">
              Record a voice memo to add a note.
            </ThemedText>
          )}

          {media.map((item) => (
            <MediaCard {...item} key={item.id} />
          ))}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: Space.screenX,
    paddingTop: Space.screenX,
    gap: Space.stackCards,
  },
  feed: {
    gap: Space.stackCards,
    paddingBottom: BottomTabInset + Space.stackCards,
  },
});
