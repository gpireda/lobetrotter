import MediaCard from "@/components/media-card/media-card";
import { MediaStatus } from "@/models/media";
import { mediaFixture } from "@/test/media-fixture";
import { render, screen } from "@testing-library/react-native";

describe("MediaCard", () => {
  it("renders an audio card from media fields", async () => {
    const media = mediaFixture({
      title: "Sample audio",
      status: MediaStatus.PENDING_SYNC,
      duration: "00:09",
      transcription: "Lorem ipsum",
      tags: ["mobile"],
    });

    await render(<MediaCard {...media} />);

    expect(screen.getByLabelText("Sample audio")).toBeOnTheScreen();
    expect(screen.getByText("Sample audio")).toBeOnTheScreen();
    expect(screen.getByLabelText("Audio")).toBeOnTheScreen();
    expect(screen.getByText("Pending Sync")).toBeOnTheScreen();
    expect(screen.getByLabelText(`Waveform, 00:09`)).toBeOnTheScreen();
    expect(screen.getByText("Lorem ipsum")).toBeOnTheScreen();
    expect(screen.getByText("mobile")).toBeOnTheScreen();
  });

  it("hides transcription when it is missing", async () => {
    const media = mediaFixture({ transcription: undefined });

    await render(<MediaCard {...media} />);

    expect(screen.queryByText("Lorem ipsum")).toBeNull();
  });
});
