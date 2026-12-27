import { parseEnv } from "@/config/env.schema";
import { Media, MediaStatus, MediaType } from "@/models/media";
import { File } from "expo-file-system";

const AUDIO_UPLOAD_MIMES = ["audio/x-m4a", "audio/mp4", "video/mp4"] as const;

type AudioUploadMime = (typeof AUDIO_UPLOAD_MIMES)[number];

const AUDIO_UPLOAD_MIME_BY_EXTENSION = {
  ".m4a": "audio/mp4",
  ".mp4": "video/mp4",
} as const satisfies Record<".m4a" | ".mp4", AudioUploadMime>;

// TODO: Shared types from api
export type CreatedMedia = {
  id: string;
  status: MediaStatus;
  type: MediaType;
  createdAt: string;
};

function apiBaseUrl() {
  const env = parseEnv({
    EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL,
  });

  return env.EXPO_PUBLIC_API_URL.replace(/\/$/, "");
}

// TODO: Dynamic file name/file type
// TODO: Schema validation with Zod
export async function postMedia(media: Media): Promise<CreatedMedia> {
  if (!media.uri) throw new Error("Cannot upload media without a file URI.");

  const baseUrl = apiBaseUrl();
  const file = new File(media.uri);

  if (!file.exists) throw new Error("Recording file is missing");
  if (!file.name) throw new Error("Cannot upload media without a file name.");

  const body = new FormData();
  body.append("file", {
    uri: file.uri,
    name: file.name,
    type: audioUploadMime(file),
  } as unknown as Blob);

  const response = await fetch(`${baseUrl}/v1/media`, {
    method: "POST",
    body,
  });

  if (!response.ok) {
    throw new Error(`Media upload failed with status ${response.status}`);
  }

  return (await response.json()) as CreatedMedia;
}

function isAudioUploadMime(value: string): value is AudioUploadMime {
  return (AUDIO_UPLOAD_MIMES as readonly string[]).includes(value);
}

function audioUploadMime(file: File): AudioUploadMime {
  if (isAudioUploadMime(file.type)) return file.type;

  const extension = file.extension.toLowerCase();

  if (extension === ".m4a" || extension === ".mp4") {
    return AUDIO_UPLOAD_MIME_BY_EXTENSION[extension];
  }

  throw new Error(
    `Cannot upload media with type ${file.type || file.extension || "unknown"}`,
  );
}
