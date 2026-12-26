import { act, renderHook } from "@testing-library/react-native";
import { PropsWithChildren } from "react";

import {
  CaptureOverlayProvider,
  useCaptureOverlayState,
} from "@/state/capture-overlay";

function wrapper({ children }: PropsWithChildren) {
  return <CaptureOverlayProvider>{children}</CaptureOverlayProvider>;
}

describe("CaptureOverlayProvider", () => {
  it("opens the audio sheet from Capture and closes it from Notes or dismiss", async () => {
    const { result } = await renderHook(() => useCaptureOverlayState(), {
      wrapper,
    });

    expect(result.current.recordAudioOpen).toBe(false);

    await act(async () => {
      result.current.onCapturePress();
    });
    expect(result.current.recordAudioOpen).toBe(true);

    await act(async () => {
      result.current.onNotesPress();
    });
    expect(result.current.recordAudioOpen).toBe(false);

    await act(async () => {
      result.current.onCapturePress();
      result.current.closeRecordAudio();
    });
    expect(result.current.recordAudioOpen).toBe(false);
  });
});
