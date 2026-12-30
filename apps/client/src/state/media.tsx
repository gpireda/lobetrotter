import { Media } from "@/models/media";
import { useIsNetworkReliable } from "@/services/connectivity";
import { insertMedia, loadPendingMedia } from "@/services/media-store";
import { createMediaSync } from "@/services/media-sync";
import {
  createContext,
  PropsWithChildren,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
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
  const deviceHasNetwork = useIsNetworkReliable();
  const syncRef = useRef<ReturnType<typeof createMediaSync> | null>(null);

  if (!syncRef.current) syncRef.current = createMediaSync();

  const sync = syncRef.current;
  const networkRef = useRef(deviceHasNetwork);
  const mountedRef = useRef(true);

  useEffect(() => {
    networkRef.current = deviceHasNetwork;
  }, [deviceHasNetwork]);

  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const shouldKeepChecking = useCallback(
    () => mountedRef.current && networkRef.current,
    [],
  );

  useEffect(() => {
    let cancelled = false;

    (async function () {
      let pendingLocal: Media[] = [];
      try {
        pendingLocal = await loadPendingMedia();
      } catch (cause) {
        console.error(new Error("Could not load pending media.", { cause }));
      }

      if (cancelled) return;

      setMedia((current) => {
        const nonPendingLocal = current.filter(
          (media) => !pendingLocal.some((pending) => pending.id === media.id),
        );

        return nonPendingLocal.concat(pendingLocal);
      });

      setIsLoaded(true);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isLoaded || !deviceHasNetwork) return;

    let cancelled = false;

    sync.confirmStoredUploads(shouldKeepChecking);

    (async function () {
      const ok = await sync.syncPending(() => !cancelled);

      if (!ok || cancelled) return;

      const next = await sync.fetchFeed();

      if (next && !cancelled) setMedia(next);
    })();

    return () => {
      cancelled = true;
    };
  }, [deviceHasNetwork, isLoaded, shouldKeepChecking, sync]);

  const addMedia = useCallback(
    async (media: Media) => {
      await insertMedia(media);

      setMedia((current) => {
        const deduped = current.filter(({ id }) => media.id !== id);
        return [media].concat(deduped);
      });

      if (!deviceHasNetwork) return;

      await sync.upload(media);
      sync.confirmStoredUploads(shouldKeepChecking);

      const next = await sync.fetchFeed();

      if (next) setMedia(next);
    },
    [deviceHasNetwork, shouldKeepChecking, sync],
  );

  const value = useMemo(
    () => ({ media, isLoaded, addMedia }),
    [media, isLoaded, addMedia],
  );

  return (
    <MediaContext.Provider value={value}>{children}</MediaContext.Provider>
  );
}

export function useMedia() {
  const context = use(MediaContext);

  if (!context) throw new Error("useMedia must be used within MediaProvider.");

  return context;
}
