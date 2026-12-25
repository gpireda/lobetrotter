import HomeScreen from "@/app";
import RootLayout from "@/app/_layout";
import { renderRouter, screen } from "expo-router/testing-library";

jest.mock("expo-splash-screen", () => ({
  preventAutoHideAsync: jest.fn(),
  hideAsync: jest.fn(),
}));

describe("RootLayout", () => {
  it("renders Field Notes through the media provider", async () => {
    await renderRouter(
      {
        _layout: RootLayout,
        index: HomeScreen,
      },
      {
        initialUrl: "/",
      },
    );

    expect(
      screen.getByRole("header", { name: "Field Notes" }),
    ).toBeOnTheScreen();
    expect(
      screen.getByText("Record a voice memo to add a note."),
    ).toBeOnTheScreen();
  });
});
