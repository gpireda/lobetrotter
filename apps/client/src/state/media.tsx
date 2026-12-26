import { Media } from "@/models/media";
import { insertMedia } from "@/services/media-store";
import {
  createContext,
  PropsWithChildren,
  use,
  useMemo,
  useState,
} from "react";

export type MediaContextValue = {
  media: Media[];
  isLoaded: boolean;
  addMedia: (item: Media) => Promise<void>;
};

const MediaContext = createContext<MediaContextValue | null>(null);

export function MediaProvider({ children }: PropsWithChildren) {
  const [media, setMedia] = useState<Media[]>([]);
  const isLoaded = true;

  const value = useMemo(() => {
    const addMedia = async (media: Media) => {
      await insertMedia(media);

      setMedia((current) => {
        const clone = structuredClone(current);
        clone.unshift(media);

        return clone;
      });
    };

    return {
      media,
      isLoaded,
      addMedia,
    };
  }, [isLoaded, media]);

  return (
    <MediaContext.Provider value={value}>{children}</MediaContext.Provider>
  );
}

export function useMedia() {
  const context = use(MediaContext);

  if (!context) throw new Error("useMedia must be used within MediaProvider.");

  return context;
}
