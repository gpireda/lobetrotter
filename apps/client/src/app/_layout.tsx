import AppTabs from "@/components/app-tabs";
import RecordAudioSheet from "@/components/record-audio-sheet";
import { CaptureOverlayProvider } from "@/state/capture-overlay";
import { MediaProvider } from "@/state/media";
import { useCaptureOverlay } from "@/view-models/use-capture-overlay";
import { useRecordAudioSheet } from "@/view-models/use-record-audio-sheet";
import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { Alert, useColorScheme } from "react-native";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();

  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  const theme = colorScheme === "dark" ? DarkTheme : DefaultTheme;

  return (
    <ThemeProvider value={theme}>
      <MediaProvider>
        <CaptureOverlayProvider>
          <RootNavigator />
        </CaptureOverlayProvider>
      </MediaProvider>
    </ThemeProvider>
  );
}

function RootNavigator() {
  const { onCapturePress, onNotesPress, recordAudioOpen, closeRecordAudio } =
    useCaptureOverlay();

  return (
    <>
      <AppTabs onCapturePress={onCapturePress} onNotesPress={onNotesPress} />
      <RecordAudioSheetBinding
        isPresented={recordAudioOpen}
        onDismiss={closeRecordAudio}
      />
    </>
  );
}

function RecordAudioSheetBinding({
  isPresented,
  onDismiss,
}: {
  isPresented: boolean;
  onDismiss: () => void;
}) {
  const sheet = useRecordAudioSheet({ isPresented, onDismiss });

  function confirmDiscard() {
    Alert.alert(
      "Discard recording?",
      "The current timer and recording will be discarded.",
      [
        { text: "Keep", style: "cancel" },
        {
          text: "Discard",
          style: "destructive",
          onPress: () => sheet.discard(),
        },
      ],
    );
  }

  function handleCancel() {
    if (sheet.needsDiscardConfirm) {
      confirmDiscard();
      return;
    }

    sheet.dismiss();
  }

  function handleBackdropPressed() {
    if (sheet.isRecording) {
      sheet.toggleRecording();
      return;
    }

    if (sheet.isReviewing) {
      confirmDiscard();
      return;
    }

    sheet.dismiss();
  }

  return (
    <RecordAudioSheet
      canSave={sheet.canSave}
      defaultTitle={sheet.defaultTitle}
      error={sheet.error}
      isPlaying={sheet.isPlaying}
      isPresented={isPresented}
      isRecording={sheet.isRecording}
      isReviewing={sheet.isReviewing}
      levels={sheet.levels}
      onBackdropPress={handleBackdropPressed}
      onCancel={handleCancel}
      onSave={sheet.save}
      onTitleChange={sheet.setTitle}
      onTogglePlayback={sheet.togglePlayback}
      onToggleRecording={sheet.toggleRecording}
      tickLabel={sheet.tickLabel}
      title={sheet.title}
    />
  );
}
