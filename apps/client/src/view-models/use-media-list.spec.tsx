import { MediaStatus } from '@/models/media';
import { useIsNetworkReliable } from '@/services/connectivity';
import { fetchMediaList } from '@/services/media-api';
import { MediaProvider, useMedia } from '@/state/media';
import { mediaFixture } from '@/test/media-fixture';
import { useMediaList } from '@/view-models/use-media-list';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { PropsWithChildren } from 'react';

jest.mock('@/services/media-store');
jest.mock('@/services/connectivity');
jest.mock('@/services/media-api');

beforeEach(() => {
  jest.mocked(useIsNetworkReliable).mockReset().mockReturnValue(false);
  jest.mocked(fetchMediaList).mockReset().mockResolvedValue([]);
});

describe('useMediaList', () => {
  it('is empty after the provider mounts', async () => {
    const { result } = await renderHook(() => useMediaList(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoaded).toBe(true);
    });

    expect(result.current.isEmpty).toBe(true);
    expect(result.current.isRefreshing).toBe(false);
    expect(typeof result.current.refresh).toBe('function');
    expect(result.current.media).toEqual([]);
  });

  it('is not empty after addMedia', async () => {
    const { result } = await renderHook(
      () => ({
        list: useMediaList(),
        media: useMedia(),
      }),
      { wrapper },
    );

    await waitFor(() => {
      expect(result.current.list.isLoaded).toBe(true);
    });

    await act(
      async () =>
        await result.current.media.addMedia(
          mediaFixture({ uri: 'file://documents/audio/1.m4a' }),
        ),
    );

    expect(result.current.list.isEmpty).toBe(false);
    expect(result.current.list.media).toHaveLength(1);
  });

  it('refreshes the feed through the forwarded refresh callback', async () => {
    jest.mocked(useIsNetworkReliable).mockReturnValue(true);

    const { result } = await renderHook(() => useMediaList(), { wrapper });
    await waitFor(() => expect(fetchMediaList).toHaveBeenCalledTimes(1));

    jest.mocked(fetchMediaList).mockResolvedValueOnce([
      {
        id: '3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67',
        status: MediaStatus.PENDING,
        type: 'AUDIO',
        title: 'Pulled note',
        createdAt: '2026-12-30T16:00:00.000Z',
        stored: true,
      },
    ]);

    await act(async () => result.current.refresh());

    expect(result.current.isRefreshing).toBe(false);
    expect(result.current.isEmpty).toBe(false);
    expect(result.current.media.map((item) => item.title)).toEqual([
      'Pulled note',
    ]);
  });
});

function wrapper({ children }: PropsWithChildren) {
  return <MediaProvider>{children}</MediaProvider>;
}
