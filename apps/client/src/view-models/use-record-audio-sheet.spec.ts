import { act, renderHook } from "@testing-library/react-native";

import { useRecordAudioSheet } from "@/view-models/use-record-audio-sheet";

describe("useRecordAudioSheet", () => {
  it("keeps an editable idle title and resets it when the sheet closes", async () => {
    const onDismiss = jest.fn();
    const { result, rerender } = await renderHook(
      ({ isPresented }: { isPresented: boolean }) =>
        useRecordAudioSheet({ isPresented, onDismiss }),
      { initialProps: { isPresented: true } },
    );

    expect(result.current.title).toBe("Voice memo");
    expect(result.current.tickLabel).toBe("00:00");
    expect(result.current.canSave).toBe(false);

    await act(async () => {
      result.current.setTitle("Standup");
    });
    expect(result.current.title).toBe("Standup");

    await rerender({ isPresented: false });
    expect(result.current.title).toBe("Voice memo");
  });
});
