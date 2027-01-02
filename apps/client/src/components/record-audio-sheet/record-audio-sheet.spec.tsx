import RecordAudioSheet, {
  RecordAudioSheetProps,
} from '@/components/record-audio-sheet/record-audio-sheet';
import { render, screen, userEvent } from '@testing-library/react-native';
import { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

jest.mock('@expo/ui', () => {
  const { View } =
    jest.requireActual<typeof import('react-native')>('react-native');

  return {
    BottomSheet: ({
      children,
      isPresented,
    }: {
      children: ReactNode;
      isPresented: boolean;
    }) => (isPresented ? <View>{children}</View> : null),
    RNHostView: ({ children }: { children: ReactNode }) => (
      <View>{children}</View>
    ),
  };
});

describe('RecordAudioSheet', () => {
  it('shows idle memo chrome', async () => {
    await render(
      <SafeAreaProvider initialMetrics={safeAreaMetrics}>
        <RecordAudioSheet {...sheetProps()} />
      </SafeAreaProvider>,
    );

    expect(screen.getByLabelText('Note title')).toBeOnTheScreen();
    expect(screen.getByText('00:00')).toBeOnTheScreen();
    expect(screen.getByLabelText('Start recording')).toBeOnTheScreen();
    expect(screen.getByText('Tap to rename')).toBeOnTheScreen();
  });

  it('shows the Recording tag while recording', async () => {
    await render(
      <SafeAreaProvider initialMetrics={safeAreaMetrics}>
        <RecordAudioSheet
          {...sheetProps({ isRecording: true, tickLabel: '00:03' })}
        />
      </SafeAreaProvider>,
    );

    expect(screen.getByLabelText('Recording')).toBeOnTheScreen();
    expect(screen.getByLabelText('Stop recording')).toBeOnTheScreen();
    expect(screen.queryByText('Tap to rename')).toBeNull();
    expect(screen.getByText('00:03')).toBeOnTheScreen();
  });

  it('shows review controls and calls save', async () => {
    const onSave = jest.fn();

    await render(
      <SafeAreaProvider initialMetrics={safeAreaMetrics}>
        <RecordAudioSheet
          {...sheetProps({
            isReviewing: true,
            canSave: true,
            tickLabel: '00:04',
            onSave,
          })}
        />
      </SafeAreaProvider>,
    );

    expect(screen.getByLabelText('Play recording')).toBeOnTheScreen();
    expect(screen.getByLabelText('Discard')).toBeOnTheScreen();

    await userEvent.press(screen.getByLabelText('Save recording'));
    expect(onSave).toHaveBeenCalledTimes(1);
  });
});

const safeAreaMetrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function sheetProps(
  overrides: Partial<RecordAudioSheetProps> = {},
): RecordAudioSheetProps {
  return {
    isPresented: true,
    title: 'Sample title',
    defaultTitle: 'Sample default title',
    isRecording: false,
    isReviewing: false,
    isPlaying: false,
    tickLabel: '00:00',
    levels: [-160, -160],
    error: null,
    canSave: false,
    onTitleChange: jest.fn(),
    onCancel: jest.fn(),
    onToggleRecording: jest.fn(),
    onTogglePlayback: jest.fn(),
    onSave: jest.fn(),
    onBackdropPress: jest.fn(),
    ...overrides,
  };
}
