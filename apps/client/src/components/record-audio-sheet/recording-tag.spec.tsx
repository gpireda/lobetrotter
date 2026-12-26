import { RecordAudioSheetRecordingTag } from "@/components/record-audio-sheet/recording-tag";
import { render, screen } from "@testing-library/react-native";

describe("RecordAudioSheetRecordingTag", () => {
  it("shows the Recording pill", async () => {
    await render(<RecordAudioSheetRecordingTag />);

    expect(screen.getByLabelText("Recording")).toBeOnTheScreen();
    expect(screen.getByText("Recording")).toBeOnTheScreen();
  });
});
