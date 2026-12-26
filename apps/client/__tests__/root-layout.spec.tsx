import HomeScreen from "@/app";
import RootLayout from "@/app/_layout";
import CaptureScreen from "@/app/capture";
import { fireEvent, renderRouter, screen } from "expo-router/testing-library";
import { ReactNode } from "react";

jest.mock("expo-splash-screen", () => ({
  preventAutoHideAsync: jest.fn(),
  hideAsync: jest.fn(),
}));

jest.mock("@expo/ui", () => {
  const { View } = require("react-native");

  return {
    BottomSheet: ({
      children,
      isPresented,
    }: {
      children: ReactNode;
      isPresented: boolean;
    }) => (isPresented ? <View>{children}</View> : null),
    RNHostView: ({ children }: { children: ReactNode }) => (
      <View>{children}</View>
    ),
  };
});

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

  it("keeps Field Notes when Capture is pressed and opens the idle voice memo sheet", async () => {
    await pressDisabledCapture();

    expect(screen).toHavePathname("/");
    expect(
      screen.getByRole("header", { name: "Field Notes" }),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText("Note title")).toBeOnTheScreen();
    expect(screen.getByText("00:00")).toBeOnTheScreen();
  });

  it("closes the idle voice memo sheet when Notes is pressed", async () => {
    await pressDisabledCapture();
    expect(screen.getByLabelText("Note title")).toBeOnTheScreen();

    await pressNotes();
    expect(screen.queryByLabelText("Note title")).toBeNull();
    expect(
      screen.getByRole("header", { name: "Field Notes" }),
    ).toBeOnTheScreen();
  });
});

async function pressDisabledCapture() {
  await fireEvent(tabsHost(), "tabSelectionPrevented", {
    nativeEvent: {
      selectedScreenKey: "index",
      preventedScreenKey: "capture",
      provenance: 0,
    },
  });
}

async function pressNotes() {
  await fireEvent(tabsHost(), "tabSelected", {
    nativeEvent: {
      selectedScreenKey: "index",
      provenance: 0,
      actionOrigin: "user",
    },
  });
}

function tabsHost() {
  const host = screen.root?.queryAll(
    (node) => typeof node.props.onTabSelectionPrevented === "function",
  )[0];

  if (!host) {
    throw new Error("NativeTabs host with onTabSelectionPrevented is missing.");
  }

  return host;
}
