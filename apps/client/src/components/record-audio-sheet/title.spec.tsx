import { RecordAudioSheetTitle } from "@/components/record-audio-sheet/title";
import { render, screen } from "@testing-library/react-native";

describe("RecordAudioSheetTitle", () => {
  it("shows the editable title and rename hint", async () => {
    await render(
      <RecordAudioSheetTitle
        defaultTitle="Voice memo"
        isRecording={false}
        onTitleChange={jest.fn()}
        title="Sample title"
      />,
    );

    expect(screen.getByLabelText("Note title")).toBeOnTheScreen();
    expect(screen.getByText("Tap to rename")).toBeOnTheScreen();
    expect(screen.getByLabelText("Edit note title")).toBeOnTheScreen();
  });

  it("hides the rename hint while recording", async () => {
    await render(
      <RecordAudioSheetTitle
        defaultTitle="Voice memo"
        isRecording={true}
        onTitleChange={jest.fn()}
        title="Sample title"
      />,
    );

    expect(screen.queryByText("Tap to rename")).toBeNull();
  });
});
