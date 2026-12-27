import { Media } from "@/models/media";
import { insertMedia, loadPendingMedia } from "@/services/media-store";
import {
  createContext,
  PropsWithChildren,
  use,
  useEffect,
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
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const pendingMedia = await loadPendingMedia();

        if (!cancelled) setMedia(pendingMedia);
      } catch (cause) {
        console.error(new Error("Could not load pending media.", { cause }));
      } finally {
        if (!cancelled) {
          setIsLoaded(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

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
