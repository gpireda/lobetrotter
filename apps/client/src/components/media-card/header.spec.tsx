import { MediaCardHeader } from "@/components/media-card/header";
import { MediaStatus, MediaType } from "@/models/media";
import { render, screen } from "@testing-library/react-native";

describe("MediaCardHeader", () => {
  it.each([
    [MediaStatus.PENDING, "Pending"],
    [MediaStatus.PENDING_SYNC, "Pending Sync"],
    [MediaStatus.DONE, "Indexed"],
    [MediaStatus.ERROR, "Error"],
  ] as const)("labels %s as %s", async (status, label) => {
    await render(
      <MediaCardHeader
        status={status}
        title="Sample note"
        type={MediaType.AUDIO}
      />,
    );

    expect(screen.getByText("Sample note")).toBeOnTheScreen();
    expect(screen.getByText(label)).toBeOnTheScreen();
    expect(screen.getByLabelText("Audio")).toBeOnTheScreen();
  });
});
