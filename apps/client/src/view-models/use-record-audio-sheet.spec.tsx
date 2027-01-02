import { act, renderHook } from '@testing-library/react-native';

import { useRecordAudioSheet } from '@/view-models/use-record-audio-sheet';
import { requestRecordingPermissionsAsync } from 'expo-audio';
import type { AudioPlayer, AudioRecorder } from 'expo-audio';
import { PropsWithChildren } from 'react';
import { MediaProvider, useMedia } from '@/state/media';
import { MediaStatus } from '@/models/media';

jest.mock('@/services/media-store');
jest.mock('@/services/connectivity');
jest.mock('@/services/media-api');

type RecorderDouble = {
  isRecording: boolean;
  uri: string | null;
  record: jest.MockedFunction<AudioRecorder['record']>;
  stop: jest.MockedFunction<AudioRecorder['stop']>;
  prepareToRecordAsync: jest.MockedFunction<
    AudioRecorder['prepareToRecordAsync']
  >;
  getStatus: jest.MockedFunction<AudioRecorder['getStatus']>;
};

const mockRecorder: RecorderDouble = {
  isRecording: false,
  uri: 'file://cache/take.m4a',
  record: jest.fn(),
  stop: jest.fn(),
  prepareToRecordAsync: jest.fn(),
  getStatus: jest.fn(() => ({
    canRecord: true,
    isRecording: false,
    durationMillis: 1500,
    fileSize: 0,
    mediaServicesDidReset: false,
    url: 'file://cache/take.m4a',
    metering: -20,
  })),
};

type PlayerDouble = {
  replace: jest.MockedFunction<AudioPlayer['replace']>;
  pause: jest.MockedFunction<AudioPlayer['pause']>;
  play: jest.MockedFunction<AudioPlayer['play']>;
  seekTo: jest.MockedFunction<AudioPlayer['seekTo']>;
};

const mockPlayer: PlayerDouble = {
  replace: jest.fn(),
  pause: jest.fn(),
  play: jest.fn(),
  seekTo: jest.fn(),
};

jest.mock('expo-audio', () => ({
  RecordingPresets: { HIGH_QUALITY: {} },
  requestRecordingPermissionsAsync: jest.fn(),
  setAudioModeAsync: jest.fn(),
  useAudioRecorder: () => mockRecorder,
  useAudioRecorderState: () => ({ durationMillis: 0 }),
  useAudioPlayer: () => mockPlayer,
  useAudioPlayerStatus: () => ({
    playing: false,
    didJustFinish: false,
    duration: 1.5,
    currentTime: 0,
  }),
}));

jest.mock('@/services/audio-store', () => ({
  persistRecording: jest.fn(async () => 'file://documents/audio/1.m4a'),
  discardRecordingFile: jest.fn(),
}));

describe('useRecordAudioSheet', () => {
  const onDismiss = jest.fn();

  beforeEach(() => {
    onDismiss.mockReset();
    mockRecorder.record.mockReset();
    mockRecorder.stop.mockReset();
    mockRecorder.prepareToRecordAsync.mockReset();
    mockRecorder.isRecording = false;
    jest.mocked(requestRecordingPermissionsAsync).mockResolvedValue({
      granted: true,
    } as Awaited<ReturnType<typeof requestRecordingPermissionsAsync>>);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('starts the idle waveform at expo-audio silence', async () => {
    const { result } = await renderHook(
      () => useRecordAudioSheet({ isPresented: true, onDismiss }),
      { wrapper },
    );

    expect(result.current.levels).toHaveLength(32);
    expect(result.current.levels.every((metering) => metering === -160)).toBe(
      true,
    );
  });

  it('appends recorder metering to the waveform', async () => {
    jest.useFakeTimers();

    const { result } = await renderHook(
      () => useRecordAudioSheet({ isPresented: true, onDismiss }),
      { wrapper },
    );

    await act(async () => await result.current.toggleRecording());
    mockRecorder.isRecording = true;

    await act(async () => jest.advanceTimersByTime(80));

    expect(result.current.levels.at(-1)).toBe(-20);
  });

  it('sets an error when microphone permission is denied', async () => {
    jest.mocked(requestRecordingPermissionsAsync).mockResolvedValue({
      granted: false,
    } as Awaited<ReturnType<typeof requestRecordingPermissionsAsync>>);

    const { result } = await renderHook(
      () => useRecordAudioSheet({ isPresented: true, onDismiss }),
      { wrapper },
    );

    await act(async () => await result.current.toggleRecording());

    expect(result.current.error).toBe(
      'Microphone permission is required to record.',
    );
    expect(result.current.isRecording).toBe(false);
  });

  it('sets an error when microphone permission is denied', async () => {
    jest.mocked(requestRecordingPermissionsAsync).mockResolvedValue({
      granted: false,
    } as Awaited<ReturnType<typeof requestRecordingPermissionsAsync>>);

    const { result } = await renderHook(
      () => useRecordAudioSheet({ isPresented: true, onDismiss }),
      { wrapper },
    );

    await act(async () => await result.current.toggleRecording());

    expect(result.current.error).toBe(
      'Microphone permission is required to record.',
    );
    expect(result.current.isRecording).toBe(false);
  });

  it('saves a pending-sync audio file', async () => {
    const { result } = await renderHook(
      () => ({
        sheet: useRecordAudioSheet({ isPresented: true, onDismiss }),
        media: useMedia(),
      }),
      { wrapper },
    );

    await act(async () => await result.current.sheet.toggleRecording());
    mockRecorder.isRecording = true;

    await act(async () => await result.current.sheet.toggleRecording());
    await act(async () => await result.current.sheet.save());

    expect(result.current.media.media[0]).toMatchObject({
      status: MediaStatus.PENDING_SYNC,
      title: 'Voice memo',
      tags: [],
      uri: 'file://documents/audio/1.m4a',
    });

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('keeps an editable idle title and resets it when the sheet closes', async () => {
    const { result, rerender } = await renderHook(
      ({ isPresented }: { isPresented: boolean }) =>
        useRecordAudioSheet({
          isPresented,
          onDismiss,
        }),
      { initialProps: { isPresented: true }, wrapper },
    );

    expect(result.current.title).toBe('Voice memo');
    expect(result.current.tickLabel).toBe('00:00');
    expect(result.current.canSave).toBe(false);

    await act(async () => result.current.setTitle('Standup'));
    expect(result.current.title).toBe('Standup');

    await rerender({ isPresented: false });
    expect(result.current.title).toBe('Voice memo');
  });
});

function wrapper({ children }: PropsWithChildren) {
  return <MediaProvider>{children}</MediaProvider>;
}
