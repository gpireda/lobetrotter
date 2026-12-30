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
  isRefreshing: boolean;
  addMedia: (item: Media) => Promise<void>;
  refresh: () => Promise<void>;
};

const MediaContext = createContext<MediaContextValue | null>(null);

export function MediaProvider({ children }: PropsWithChildren) {
  const [media, setMedia] = useState<Media[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const deviceHasNetwork = useIsNetworkReliable();
  const syncRef = useRef<ReturnType<typeof createMediaSync> | null>(null);

  if (!syncRef.current) syncRef.current = createMediaSync();

  const sync = syncRef.current;
  const networkRef = useRef(deviceHasNetwork);
  const mountedRef = useRef(true);
  const refreshInFlightRef = useRef<Promise<void> | null>(null);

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

  const refresh = useCallback((): Promise<void> => {
    if (!mountedRef.current || !networkRef.current) return Promise.resolve();

    if (refreshInFlightRef.current) return refreshInFlightRef.current;

    setIsRefreshing(true);

    const performRefresh = async function () {
      sync.confirmStoredUploads(shouldKeepChecking);

      const ok = await sync.syncPending(shouldKeepChecking);

      if (!ok || !shouldKeepChecking()) return;

      const next = await sync.fetchFeed();

      if (next && shouldKeepChecking()) setMedia(next);
    };

    refreshInFlightRef.current = performRefresh().finally(() => {
      refreshInFlightRef.current = null;

      if (mountedRef.current) setIsRefreshing(false);
    });

    return refreshInFlightRef.current;
  }, [shouldKeepChecking, sync]);

  const value = useMemo(
    () => ({ media, isLoaded, isRefreshing, addMedia, refresh }),
    [media, isLoaded, isRefreshing, addMedia, refresh],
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
