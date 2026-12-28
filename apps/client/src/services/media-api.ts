import { parseEnv } from "@/config/env.schema";
import { Media } from "@/models/media";
import {
  CreateMediaResponseDto,
  createMediaResponseSchema,
  mediaUpload,
  type MediaUploadMime,
} from "@lobetrotter/api-schema";
import { File } from "expo-file-system";

const AUDIO_UPLOAD_MIME_BY_EXTENSION = {
  ".m4a": "audio/mp4",
  ".mp4": "video/mp4",
} as const satisfies Record<".m4a" | ".mp4", MediaUploadMime>;

function apiBaseUrl() {
  const env = parseEnv({
    EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL,
  });

  return env.EXPO_PUBLIC_API_URL.replace(/\/$/, "");
}
export async function postMedia(media: Media): Promise<CreateMediaResponseDto> {
  if (!media.uri) throw new Error("Cannot upload media without a file URI.");

  const baseUrl = apiBaseUrl();
  const file = new File(media.uri);

  if (!file.exists) throw new Error("Recording file is missing");
  if (!file.name) throw new Error("Cannot upload media without a file name.");

  const body = new FormData();

  body.append(mediaUpload.field, {
    uri: file.uri,
    name: file.name,
    type: audioUploadMime(file),
  } as unknown as Blob);

  body.append("title", media.title);

  const response = await fetch(`${baseUrl}/v1/media`, {
    method: "POST",
    body,
  });

  if (!response.ok) {
    throw new Error(`Media upload failed with status ${response.status}`);
  }

  try {
    return createMediaResponseSchema.parse(await response.json());
  } catch (error) {
    throw new Error("Media upload returned an invalid response.", {
      cause: error,
    });
  }
}

function isAudioUploadMime(value: string): value is MediaUploadMime {
  return (mediaUpload.mimes as readonly string[]).includes(value);
}

function audioUploadMime(file: File): MediaUploadMime {
  if (isAudioUploadMime(file.type)) return file.type;

  const extension = file.extension.toLowerCase();

  if (extension === ".m4a" || extension === ".mp4") {
    return AUDIO_UPLOAD_MIME_BY_EXTENSION[extension];
  }

  throw new Error(
    `Cannot upload media with type ${file.type || file.extension || "unknown"}`,
  );
}
