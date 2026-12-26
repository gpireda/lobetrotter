import { RecordAudioSheetActions } from "@/components/record-audio-sheet/actions";
import { render, screen, userEvent } from "@testing-library/react-native";

describe("RecordAudioSheetActions", () => {
  it("shows idle cancel and start recording", async () => {
    await render(<RecordAudioSheetActions {...actionProps()} />);

    expect(screen.getByLabelText("Cancel")).toBeOnTheScreen();
    expect(screen.getByLabelText("Start recording")).toBeOnTheScreen();
    expect(screen.queryByLabelText("Save recording")).toBeNull();
  });

  it("shows stop while recording", async () => {
    await render(
      <RecordAudioSheetActions {...actionProps({ isRecording: true })} />,
    );

    expect(screen.getByLabelText("Stop recording")).toBeOnTheScreen();
  });

  it("shows review controls and calls save", async () => {
    const onSave = jest.fn();

    await render(
      <RecordAudioSheetActions
        {...actionProps({ isReviewing: true, canSave: true, onSave })}
      />,
    );

    expect(screen.getByLabelText("Discard")).toBeOnTheScreen();
    expect(screen.getByLabelText("Play recording")).toBeOnTheScreen();

    await userEvent.press(screen.getByLabelText("Save recording"));
    expect(onSave).toHaveBeenCalledTimes(1);
  });
});

function actionProps(
  overrides: Partial<Parameters<typeof RecordAudioSheetActions>[0]> = {},
) {
  return {
    canSave: false,
    isPlaying: false,
    isRecording: false,
    isReviewing: false,
    onCancel: jest.fn(),
    onSave: jest.fn(),
    onTogglePlayback: jest.fn(),
    onToggleRecording: jest.fn(),
    ...overrides,
  };
}
