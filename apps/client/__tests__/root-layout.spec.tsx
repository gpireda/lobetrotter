import HomeScreen from "@/app";
import RootLayout from "@/app/_layout";
import CaptureScreen from "@/app/capture";
import { renderRouter, screen, testRouter } from "expo-router/testing-library";

jest.mock("expo-splash-screen", () => ({
  preventAutoHideAsync: jest.fn(),
  hideAsync: jest.fn(),
}));

describe("RootLayout", () => {
  beforeEach(async () => {
    await renderRouter(
      {
        _layout: RootLayout,
        index: HomeScreen,
        capture: CaptureScreen,
      },
      {
        initialUrl: "/",
      },
    );
  });

  it("renders Field Notes through the media provider", async () => {
    expect(
      screen.getByRole("header", { name: "Field Notes" }),
    ).toBeOnTheScreen();
    expect(
      screen.getByText("Record a voice memo to add a note."),
    ).toBeOnTheScreen();
  });

  it("shows Notes and Capture tabs", async () => {
    expect(
      screen.root?.queryAll((node) => node.props.title === "Notes"),
    ).toHaveLength(1);
    expect(
      screen.root?.queryAll((node) => node.props.title === "Capture"),
    ).toHaveLength(1);
  });

  it("opens the Capture route", async () => {
    await testRouter.navigate("/capture");
    expect(screen).toHavePathname("/capture");
  });
});
