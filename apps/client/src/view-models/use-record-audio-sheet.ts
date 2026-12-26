import { useEffect, useState } from "react";

import { DEFAULT_MEDIA_TITLE } from "@/models/media";

const WAVEFORM_BAR_COUNT = 32;
const WAVEFORM_IDLE_LEVEL = 0.12;

export function formatTick(tick: number) {
  const minutes = Math.floor(tick / 60);
  const seconds = tick % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function idleWaveform() {
  return Array.from({ length: WAVEFORM_BAR_COUNT }, () => WAVEFORM_IDLE_LEVEL);
}

type UseRecordAudioSheetArgs = {
  isPresented: boolean;
  onDismiss: () => void;
};

export function useRecordAudioSheet({
  isPresented,
  onDismiss,
}: UseRecordAudioSheetArgs) {
  const [title, setTitle] = useState(DEFAULT_MEDIA_TITLE);

  useEffect(() => {
    if (!isPresented) {
      setTitle(DEFAULT_MEDIA_TITLE);
    }
  }, [isPresented]);

  return {
    title,
    setTitle,
    defaultTitle: DEFAULT_MEDIA_TITLE,
    isRecording: false,
    isReviewing: false,
    isPlaying: false,
    tickLabel: formatTick(0),
    levels: idleWaveform(),
    error: null,
    canSave: false,
    needsDiscardConfirm: false,
    toggleRecording: async () => undefined,
    togglePlayback: async () => undefined,
    dismiss: async () => {
      onDismiss();
    },
    discard: async () => {
      onDismiss();
    },
    save: async () => undefined,
  };
}
