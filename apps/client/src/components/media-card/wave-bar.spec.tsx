import { WaveBar } from "@/components/media-card/wave-bar";
import { render, screen } from "@testing-library/react-native";

const timestamp = new Date("2026-12-25T15:04:00.000Z");

describe("WaveBar", () => {
  it("shows duration when present", async () => {
    await render(
      <WaveBar duration="00:12" meta="Saved locally" timestamp={timestamp} />,
    );

    expect(screen.getByLabelText("Waveform, 00:12")).toBeOnTheScreen();
    expect(screen.getByText("00:12")).toBeOnTheScreen();
    expect(screen.getByText("Saved locally")).toBeOnTheScreen();
  });

  it("falls back to clock time when duration is missing", async () => {
    await render(<WaveBar timestamp={timestamp} />);

    expect(screen.getByLabelText(`Waveform, 03:04 PM`)).toBeOnTheScreen();
    expect(screen.getByText("03:04 PM")).toBeOnTheScreen();
  });

  it("hides meta when it is missing", async () => {
    await render(<WaveBar duration="00:12" timestamp={timestamp} />);

    expect(screen.queryByText("Saved locally")).toBeNull();
  });
});
