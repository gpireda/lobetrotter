import {
  discardRecordingFile,
  persistRecording,
} from "@/services/voice-memo-store";
import { File, Paths } from "expo-file-system";

describe("voice-memo-store", () => {
  it("does nothing when discard uri is missing", () => {
    expect(() => discardRecordingFile(null)).not.toThrow();
  });

  it("does nothing when the recording file is already gone", () => {
    expect(() =>
      discardRecordingFile(new File(Paths.cache, "missing.m4a").uri),
    ).not.toThrow();
  });

  it("deletes an existing recording", () => {
    const file = new File(Paths.cache, "take.m4a");
    file.writeSync("memo-bytes");

    discardRecordingFile(file.uri);

    expect(file.exists).toBe(false);
  });

  it("throws when the source file is missing", async () => {
    await expect(
      persistRecording(new File(Paths.cache, "missing.m4a").uri),
    ).rejects.toThrow("Recording file is missing.");
  });

  it("copies the take into documents/audio", async () => {
    const source = new File(Paths.cache, "take.m4a");
    source.writeSync("memo-bytes");

    const uri = await persistRecording(source.uri);
    const stored = new File(uri);

    expect(stored.exists).toBe(true);
    expect(uri.startsWith(Paths.document.uri)).toBe(true);
    expect(uri.includes("/audio/")).toBe(true);
    expect(uri.endsWith(".m4a")).toBe(true);
    expect(await stored.text()).toBe("memo-bytes");
    expect(source.exists).toBe(true);
  });
});
