import { RecordAudioSheetWaveform } from "@/components/record-audio-sheet/waveform";
import { render, screen } from "@testing-library/react-native";

describe("RecordAudioSheetWaveform", () => {
  it("labels the recording waveform", async () => {
    await render(
      <RecordAudioSheetWaveform isReviewing={false} levels={[0.12, 0.4]} />,
    );

    expect(screen.getByLabelText("Recording waveform")).toBeOnTheScreen();
  });
});
