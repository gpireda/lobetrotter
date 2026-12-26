import { renderHook } from "@testing-library/react-native";

import { useCaptureOverlay } from "@/view-models/use-capture-overlay";

describe("useCaptureOverlay", () => {
  it("throws outside CaptureOverlayProvider", async () => {
    await expect(renderHook(() => useCaptureOverlay())).rejects.toThrow(
      "useCaptureOverlayState must be used within CaptureOverlayProvider.",
    );
  });
});
