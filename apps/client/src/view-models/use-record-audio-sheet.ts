import { useEffect, useRef, useState } from "react";

import {
  DEFAULT_MEDIA_TITLE,
  MediaStatus,
  mediaTitle,
  MediaType,
} from "@/models/media";
import { useMedia } from "@/state/media";
import {
  RecordingOptions,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";
import { discardRecordingFile, persistRecording } from "@/services/audio-store";

const WAVEFORM_BAR_COUNT = 32;
const METERING_POLL_MS = 80;
const METERING_SILENCE_DB = -160;
const MIN_SAVE_DURATION_MS = 1000;

type UseRecordAudioSheetInput = {
  isPresented: boolean;
  onDismiss: () => void;
};

const recordingOptions: RecordingOptions = {
  ...RecordingPresets.HIGH_QUALITY,
  isMeteringEnabled: true,
};

export function useRecordAudioSheet({
  isPresented,
  onDismiss,
}: UseRecordAudioSheetInput) {
  const { addMedia } = useMedia();

  const recorder = useAudioRecorder(recordingOptions);
  const recorderState = useAudioRecorderState(recorder, 500);
  const player = useAudioPlayer(null);
  const playerStatus = useAudioPlayerStatus(player);
  const liveTick = Math.floor(recorderState.durationMillis / 1000);

  const [isRecording, setIsRecording] = useState(false);
  const [reviewUri, setReviewUri] = useState<string | null>(null);
  const [reviewTick, setReviewTick] = useState(0);
  const [reviewDurationMillis, setReviewDurationMillis] = useState(0);
  const [levels, setLevels] = useState(idleWaveform);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState(DEFAULT_MEDIA_TITLE);

  const busyRef = useRef(false);
  const presentedRef = useRef(isPresented);
  const durationMillisRef = useRef(0);

  const isReviewing = reviewUri !== null;
  const tick = isReviewing ? reviewTick : liveTick;
  const canSave = isReviewing && reviewDurationMillis >= MIN_SAVE_DURATION_MS;

  useEffect(() => {
    presentedRef.current = isPresented;
  }, [isPresented]);

  useEffect(() => {
    durationMillisRef.current = Math.max(
      durationMillisRef.current,
      recorderState.durationMillis,
    );
  }, [recorderState.durationMillis]);

  useEffect(() => {
    if (!isPresented || !isRecording) {
      return;
    }

    const id = setInterval(() => {
      const metering = recorder.getStatus().metering;

      if (metering == null) return;

      setLevels((current) => [...current.slice(1), metering]);
    }, METERING_POLL_MS);

    return () => clearInterval(id);
  }, [isPresented, isRecording, recorder]);

  useEffect(() => {
    if (reviewUri) {
      player.replace(reviewUri);
      return;
    }

    player.pause();
  }, [player, reviewUri]);

  useEffect(() => {
    if (isPresented) {
      return;
    }

    (async () => {
      try {
        if (recorder.isRecording) {
          await recorder.stop();
        }
      } catch (cause) {
        console.error(new Error("Could not stop recording.", { cause }));
      } finally {
        player.pause();
        setIsRecording(false);
        setReviewUri(null);
        setReviewTick(0);
        setReviewDurationMillis(0);
        setLevels(idleWaveform());
        setError(null);
        setTitle(DEFAULT_MEDIA_TITLE);
        durationMillisRef.current = 0;
      }
    })();
  }, [isPresented, player, recorder]);

  async function startRecording() {
    const permission = await requestRecordingPermissionsAsync();

    if (!permission.granted) {
      setError("Microphone permission is required to record.");
      return;
    }

    await setAudioModeAsync({
      playsInSilentMode: true,
      allowsRecording: true,
    });

    await recorder.prepareToRecordAsync(recordingOptions);

    if (!presentedRef.current) return;

    durationMillisRef.current = 0;
    recorder.record();
    setIsRecording(true);
    setReviewUri(null);
    setReviewTick(0);
    setReviewDurationMillis(0);
    setLevels(idleWaveform());
    setError(null);
  }

  async function stopRecording() {
    const durationMillis = Math.max(
      durationMillisRef.current,
      recorder.getStatus().durationMillis,
    );

    if (recorder.isRecording) {
      await recorder.stop();
    }

    const uri = recorder.uri ?? recorder.getStatus().url;
    setIsRecording(false);

    if (!uri) {
      setError("Could not keep the recording.");
      return;
    }

    setReviewUri(uri);
    setReviewTick(Math.floor(durationMillis / 1000));
    setReviewDurationMillis(durationMillis);
    setError(
      durationMillis < MIN_SAVE_DURATION_MS
        ? "Recording is too short to save."
        : null,
    );
  }

  async function toggleRecording() {
    if (busyRef.current || isReviewing) return;

    busyRef.current = true;

    try {
      if (isRecording) {
        await stopRecording();
      } else {
        await startRecording();
      }
    } catch (cause) {
      const failure = new Error("Could not record audio", { cause });
      console.error(failure);
      setIsRecording(false);
      setError(failure.message);
    } finally {
      busyRef.current = false;
    }
  }

  async function togglePlayback() {
    if (!reviewUri || busyRef.current) return;

    busyRef.current = true;

    try {
      await setAudioModeAsync({
        playsInSilentMode: true,
        allowsRecording: false,
      });

      if (playerStatus.playing) {
        player.pause();
        return;
      }

      if (
        playerStatus.didJustFinish ||
        (playerStatus.duration > 0 &&
          playerStatus.currentTime >= playerStatus.duration)
      ) {
        await player.seekTo(0);
      }

      player.play();
    } catch (cause) {
      const failure = new Error("Could not play recording.", { cause });
      console.error(failure);
      setError(failure.message);
    } finally {
      busyRef.current = false;
    }
  }

  async function dismiss() {
    try {
      if (recorder.isRecording) {
        await recorder.stop();
      }
    } catch (cause) {
      console.error(new Error("Could not stop recording.", { cause }));
    }

    player.pause();
    setIsRecording(false);
    onDismiss();
  }

  async function discard() {
    try {
      if (recorder.isRecording) {
        await recorder.stop();
      }
    } catch (cause) {
      console.error(new Error("Could not stop recording.", { cause }));
      setIsRecording(false);
    }

    player.pause();

    try {
      const targetUri = reviewUri ?? recorder.uri ?? recorder.getStatus().url;
      discardRecordingFile(targetUri);
    } catch (cause) {
      console.error(new Error("Could not discard recording.", { cause }));
    }

    setIsRecording(false);
    setReviewUri(null);
    setReviewTick(0);
    setReviewDurationMillis(0);
    setLevels(idleWaveform());
    setError(null);
    setTitle(DEFAULT_MEDIA_TITLE);
    durationMillisRef.current = 0;
    onDismiss();
  }

  async function save() {
    if (!reviewUri || !canSave || busyRef.current) return;

    busyRef.current = true;

    try {
      player.pause();

      const storedUri = await persistRecording(reviewUri);

      if (storedUri !== reviewUri) discardRecordingFile(reviewUri);

      await addMedia({
        id: `audio-${Date.now()}`,
        status: MediaStatus.PENDING_SYNC,
        title: mediaTitle(title),
        timestamp: new Date(),
        type: MediaType.AUDIO,
        tags: [],
        duration: formatTick(reviewTick),
        meta: "Saved locally",
        uri: storedUri,
      });

      setReviewUri(null);
      setReviewTick(0);
      setReviewDurationMillis(0);
      setLevels(idleWaveform());
      setError(null);
      setTitle(DEFAULT_MEDIA_TITLE);
      durationMillisRef.current = 0;
      onDismiss();
    } catch (cause) {
      const failure = new Error("Could not save recording.", { cause });
      console.error(failure);
      setError(failure.message);
    } finally {
      busyRef.current = false;
    }
  }

  return {
    title,
    setTitle,
    defaultTitle: DEFAULT_MEDIA_TITLE,
    isRecording,
    isReviewing,
    isPlaying: playerStatus.playing,
    tickLabel: formatTick(tick),
    levels,
    error,
    canSave,
    needsDiscardConfirm: isRecording || isReviewing,
    toggleRecording,
    togglePlayback,
    dismiss,
    discard,
    save,
  };
}

export function formatTick(tick: number) {
  const minutes = Math.floor(tick / 60);
  const seconds = tick % 60;

  const formattedMinutes = String(minutes).padStart(2, "0");
  const formattedSeconds = String(seconds).padStart(2, "0");

  return `${formattedMinutes}:${formattedSeconds}`;
}

function idleWaveform() {
  return Array.from({ length: WAVEFORM_BAR_COUNT }, () => METERING_SILENCE_DB);
}
