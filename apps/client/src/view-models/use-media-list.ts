import { Media } from "@/models/media";
import { useMedia } from "@/state/media";

export type UseMediaListReturn = {
  media: Media[];
  isLoaded: boolean;
  isEmpty: boolean;
  isRefreshing: boolean;
  refresh: () => Promise<void>;
};

export function useMediaList(): UseMediaListReturn {
  const { media, isLoaded, isRefreshing, refresh } = useMedia();

  return {
    media,
    isLoaded,
    isEmpty: media.length === 0,
    isRefreshing,
    refresh,
  };
}
