import { Media } from "@/models/media";
import { useMedia } from "@/state/media";

export type UseMediaListReturn = {
  media: Media[];
  isLoaded: boolean;
  isEmpty: boolean;
};

export function useMediaList(): UseMediaListReturn {
  const { media, isLoaded } = useMedia();

  return {
    media,
    isLoaded,
    isEmpty: media.length === 0,
  };
}
