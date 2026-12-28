import HomeScreen from "@/app";
import { Media } from "@/models/media";
import { MediaProvider, useMedia } from "@/state/media";
import { mediaFixture } from "@/test/media-fixture";
import {
  act,
  render,
  screen,
  userEvent,
  waitFor,
} from "@testing-library/react-native";
import { Pressable, Text } from "react-native";

jest.mock("@/services/media-store", () => ({
  insertMedia: jest.fn(async () => undefined),
  loadPendingMedia: jest.fn(async () => []),
  updateMedia: jest.fn(async (media: Media) => media),
}));

jest.mock("@/services/connectivity", () => ({
  isNetworkReliable: jest.fn(async () => false),
}));

jest.mock("@/services/media-api", () => ({
  postMedia: jest.fn(),
}));

describe("HomeScreen", () => {
  it("shows empty copy when the list is loaded and empty", async () => {
    await render(
      <MediaProvider>
        <HomeScreen />
      </MediaProvider>,
    );

    expect(
      screen.getByRole("header", { name: "Field Notes" }),
    ).toBeOnTheScreen();

    await waitFor(() => {
      expect(
        screen.getByText("Record a voice memo to add a note."),
      ).toBeOnTheScreen();
    });
  });

  it("renders a card after media is added", async () => {
    await render(
      <MediaProvider>
        <SeedCard />
        <HomeScreen />
      </MediaProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByText("Record a voice memo to add a note."),
      ).toBeOnTheScreen();
    });

    const seedButton = screen.getByText("Seed");
    await act(async () => await userEvent.press(seedButton));

    expect(screen.getByLabelText("Seeded note")).toBeOnTheScreen();
    expect(
      screen.queryByText("Record a voice memo to add a note."),
    ).not.toBeOnTheScreen();
  });
});

function SeedCard() {
  const { addMedia } = useMedia();

  return (
    <Pressable
      onPress={() =>
        addMedia(
          mediaFixture({
            title: "Seeded note",
            uri: "file://documents/audio/seed.m4a",
          }),
        )
      }
    >
      <Text>Seed</Text>
    </Pressable>
  );
}
