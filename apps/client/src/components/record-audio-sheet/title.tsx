import { ThemedText } from "@/components/themed-text";
import { Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { SymbolView } from "expo-symbols";
import { useRef, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputInstance,
  View,
} from "react-native";

const TITLE_PENCIL_SIZE = 20;

export type RecordAudioSheetTitleProps = {
  defaultTitle: string;
  isRecording: boolean;
  onTitleChange: (title: string) => void;
  title: string;
};

export function RecordAudioSheetTitle({
  defaultTitle,
  isRecording,
  onTitleChange,
  title,
}: RecordAudioSheetTitleProps) {
  const theme = useTheme();

  const [titleFocused, setTitleFocused] = useState(false);
  const [titleWidth, setTitleWidth] = useState(0);
  const titleInputRef = useRef<TextInputInstance>(null);

  return (
    <View style={styles.titleField}>
      <View style={styles.titleInputRow}>
        <Text
          accessible={false}
          importantForAccessibility="no"
          style={[styles.title, styles.titleMeasure, { color: theme.text }]}
          onLayout={(event) => {
            const nextWidth = Math.ceil(event.nativeEvent.layout.width);
            setTitleWidth((current) =>
              current === nextWidth ? current : nextWidth,
            );
          }}
        >
          {title.length > 0 ? title : defaultTitle}
        </Text>

        <TextInput
          ref={titleInputRef}
          accessibilityLabel="Note title"
          accessibilityHint="Double tap to edit the note title"
          value={title}
          onChangeText={onTitleChange}
          onFocus={() => setTitleFocused(true)}
          onBlur={() => setTitleFocused(false)}
          placeholder={defaultTitle}
          placeholderTextColor={theme.textMuted}
          returnKeyType="done"
          maxLength={80}
          style={[
            styles.title,
            styles.titleInput,
            {
              color: theme.text,
              width: Math.max(titleWidth, TITLE_PENCIL_SIZE),
            },
          ]}
        />

        <Pressable
          accessibilityLabel="Edit note title"
          hitSlop={8}
          onPress={() => titleInputRef.current?.focus()}
          style={styles.titlePencil}
        >
          <SymbolView
            name={{ ios: "pencil", android: "edit" }}
            tintColor={titleFocused ? theme.brandLight : theme.textMuted}
            size={TITLE_PENCIL_SIZE}
          />
        </Pressable>
      </View>

      <View
        style={[
          styles.titleUnderline,
          {
            backgroundColor: titleFocused
              ? theme.brandLight
              : theme.borderSubtle,
          },
        ]}
      />

      {!isRecording && (
        <ThemedText themeColor="textMuted" style={styles.titleHint}>
          Tap to rename
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  titleField: {
    flex: 1,
    gap: Spacing.one,
  },
  titleInputRow: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: Spacing.one,
    maxWidth: "100%",
    minHeight: Spacing.six,
  },
  title: {
    fontWeight: 600,
    fontSize: 18,
    lineHeight: 24,
  },
  titleMeasure: {
    position: "absolute",
    opacity: 0,
    left: 0,
  },
  titleInput: {
    flexShrink: 1,
    padding: 0,
  },
  titleUnderline: {
    height: StyleSheet.hairlineWidth,
  },
  titleHint: {
    fontSize: 12,
    lineHeight: 16,
  },
  titlePencil: {
    transform: [{ translateY: 1 }],
  },
});
