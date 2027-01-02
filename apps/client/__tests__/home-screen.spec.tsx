import type { GetMediaListResponseDto } from '@lobetrotter/api-schema';
import HomeScreen from '@/app';
import { MediaStatus } from '@/models/media';
import { useIsNetworkReliable } from '@/services/connectivity';
import { fetchMediaList } from '@/services/media-api';
import { MediaProvider, useMedia } from '@/state/media';
import { mediaFixture } from '@/test/media-fixture';
import {
  act,
  render,
  screen,
  userEvent,
  waitFor,
} from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';

jest.mock('@/services/media-store');
jest.mock('@/services/connectivity');
jest.mock('@/services/media-api');

beforeEach(() => {
  jest.mocked(useIsNetworkReliable).mockReset().mockReturnValue(false);
  jest.mocked(fetchMediaList).mockReset().mockResolvedValue([]);
});

describe('HomeScreen', () => {
  it('shows empty copy when the list is loaded and empty', async () => {
    await render(
      <MediaProvider>
        <HomeScreen />
      </MediaProvider>,
    );

    expect(
      screen.getByRole('header', { name: 'Field Notes' }),
    ).toBeOnTheScreen();

    await waitFor(() => {
      expect(
        screen.getByText('Record a voice memo to add a note.'),
      ).toBeOnTheScreen();
    });
  });

  it('renders a card after media is added', async () => {
    await render(
      <MediaProvider>
        <SeedCard />
        <HomeScreen />
      </MediaProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByText('Record a voice memo to add a note.'),
      ).toBeOnTheScreen();
    });

    const seedButton = screen.getByText('Seed');
    await act(async () => await userEvent.press(seedButton));

    expect(screen.getByLabelText('Seeded note')).toBeOnTheScreen();
    expect(
      screen.queryByText('Record a voice memo to add a note.'),
    ).not.toBeOnTheScreen();
  });

  it('refreshes media when pulling down on the feed', async () => {
    jest.mocked(useIsNetworkReliable).mockReturnValue(true);

    await render(
      <MediaProvider>
        <HomeScreen />
      </MediaProvider>,
    );

    await waitFor(() => expect(fetchMediaList).toHaveBeenCalledTimes(1));

    let resolveList!: (items: GetMediaListResponseDto) => void;
    jest.mocked(fetchMediaList).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveList = resolve;
        }),
    );

    const getRefreshControl = () => {
      const [scrollView] = screen.container.queryAll(
        (instance) => instance.props.refreshControl != null,
      );
      expect(scrollView).toBeDefined();
      return scrollView.props.refreshControl;
    };

    expect(getRefreshControl().props.refreshing).toBe(false);

    await act(async () => {
      (getRefreshControl().props.onRefresh as () => void)();
    });

    expect(getRefreshControl().props.refreshing).toBe(true);

    await act(async () => {
      resolveList([
        {
          id: '3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67',
          status: MediaStatus.PENDING,
          type: 'AUDIO',
          title: 'Refreshed note',
          createdAt: '2026-12-30T16:00:00.000Z',
          stored: true,
        },
      ]);
    });

    await waitFor(() => {
      expect(screen.getByLabelText('Refreshed note')).toBeOnTheScreen();
    });
    expect(getRefreshControl().props.refreshing).toBe(false);
    expect(fetchMediaList).toHaveBeenCalledTimes(2);
  });

  it('keeps the feed intact without fetching when pulling down offline', async () => {
    await render(
      <MediaProvider>
        <SeedCard />
        <HomeScreen />
      </MediaProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByText('Record a voice memo to add a note.'),
      ).toBeOnTheScreen();
    });

    await act(async () => await userEvent.press(screen.getByText('Seed')));

    const [scrollView] = screen.container.queryAll(
      (instance) => instance.props.refreshControl != null,
    );
    expect(scrollView).toBeDefined();

    await act(async () => {
      (scrollView.props.refreshControl.props.onRefresh as () => void)();
    });

    expect(scrollView.props.refreshControl.props.refreshing).toBe(false);
    expect(screen.getByLabelText('Seeded note')).toBeOnTheScreen();
    expect(fetchMediaList).not.toHaveBeenCalled();
  });
});

function SeedCard() {
  const { addMedia } = useMedia();

  return (
    <Pressable
      onPress={() =>
        addMedia(
          mediaFixture({
            title: 'Seeded note',
            uri: 'file://documents/audio/seed.m4a',
          }),
        )
      }
    >
      <Text>Seed</Text>
    </Pressable>
  );
}
