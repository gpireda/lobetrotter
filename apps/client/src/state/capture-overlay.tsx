import {
  createContext,
  PropsWithChildren,
  use,
  useMemo,
  useState,
} from "react";

type CaptureOverlayContextValue = {
  recordAudioOpen: boolean;
  onCapturePress: () => void;
  onNotesPress: () => void;
  closeRecordAudio: () => void;
};

const CaptureOverlayContext = createContext<CaptureOverlayContextValue | null>(
  null,
);

export function CaptureOverlayProvider({ children }: PropsWithChildren) {
  const [recordAudioOpen, setRecordAudioOpen] = useState(false);

  const value = useMemo(
    () => ({
      recordAudioOpen,
      onCapturePress: () => setRecordAudioOpen(true),
      onNotesPress: () => setRecordAudioOpen(false),
      closeRecordAudio: () => setRecordAudioOpen(false),
    }),
    [recordAudioOpen],
  );

  return (
    <CaptureOverlayContext.Provider value={value}>
      {children}
    </CaptureOverlayContext.Provider>
  );
}

export function useCaptureOverlayState() {
  const context = use(CaptureOverlayContext);

  if (!context) {
    throw new Error(
      "useCaptureOverlayState must be used within CaptureOverlayProvider.",
    );
  }

  return context;
}
