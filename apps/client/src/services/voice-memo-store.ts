import { Directory, File, Paths } from "expo-file-system";

export function discardRecordingFile(uri: string | null) {
  if (!uri) return;

  const file = new File(uri);

  if (file.exists) {
    file.delete();
  }
}

export async function persistRecording(uri: string) {
  const source = new File(uri);

  if (!source.exists) throw new Error("Recording file is missing.");

  const directory = new Directory(Paths.document, "audio");
  directory.create({ intermediates: true, idempotent: true });

  const destination = new File(directory, `${Date.now()}.m4a`);
  await source.copy(destination);
  return destination.uri;
}
