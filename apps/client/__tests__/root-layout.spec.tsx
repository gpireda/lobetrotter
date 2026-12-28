import HomeScreen from "@/app";
import RootLayout from "@/app/_layout";
import CaptureScreen from "@/app/capture";
import { Media } from "@/models/media";
import { waitFor } from "@testing-library/react-native";
import { AudioPlayer, AudioRecorder, RecorderState } from "expo-audio";
import { fireEvent, renderRouter, screen } from "expo-router/testing-library";
import { ReactNode } from "react";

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

type RecorderDouble = {
  isRecording: boolean;
  uri: string | null;
  record: jest.MockedFunction<AudioRecorder["record"]>;
  stop: jest.MockedFunction<AudioRecorder["stop"]>;
  prepareToRecordAsync: jest.MockedFunction<
    AudioRecorder["prepareToRecordAsync"]
  >;
  getStatus: jest.MockedFunction<AudioRecorder["getStatus"]>;
};

const mockRecorder: RecorderDouble = {
  isRecording: false,
  uri: null,
  record: jest.fn(),
  stop: jest.fn(),
  prepareToRecordAsync: jest.fn(),
  getStatus: jest.fn((): RecorderState => ({
    canRecord: true,
    isRecording: false,
    durationMillis: 0,
    fileSize: 0,
    mediaServicesDidReset: false,
    url: null,
    metering: -160,
  })),
};

type PlayerDouble = {
  replace: jest.MockedFunction<AudioPlayer["replace"]>;
  pause: jest.MockedFunction<AudioPlayer["pause"]>;
  play: jest.MockedFunction<AudioPlayer["play"]>;
  seekTo: jest.MockedFunction<AudioPlayer["seekTo"]>;
};

const mockPlayer: PlayerDouble = {
  replace: jest.fn(),
  pause: jest.fn(),
  play: jest.fn(),
  seekTo: jest.fn(),
};

jest.mock("expo-audio", () => ({
  RecordingPresets: { HIGH_QUALITY: {} },
  requestRecordingPermissionsAsync: jest.fn(),
  setAudioModeAsync: jest.fn(),
  useAudioRecorder: () => mockRecorder,
  useAudioRecorderState: () => ({ durationMillis: 0 }),
  useAudioPlayer: () => mockPlayer,
  useAudioPlayerStatus: () => ({
    playing: false,
    didJustFinish: false,
    duration: 0,
    currentTime: 0,
  }),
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

    await waitFor(() => {
      expect(
        screen.getByText("Record a voice memo to add a note."),
      ).toBeOnTheScreen();
    });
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
