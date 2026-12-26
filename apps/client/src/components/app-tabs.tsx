import { NATIVE_TABS, NativeTabName } from "@/constants/native-tabs";
import { BottomTabInset } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { NativeTabs } from "expo-router/native-tabs";
import { SFSymbol } from "expo-symbols";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type AppTabsProps = {
  onCapturePress: () => void;
  onNotesPress: () => void;
};

export default function AppTabs({
  onCapturePress,
  onNotesPress,
}: AppTabsProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const iconMapper: Record<NativeTabName, SFSymbol> = {
    index: "house.fill",
    capture: "mic",
  };

  const listenerMapper: Record<NativeTabName, () => void> = {
    index: onNotesPress,
    capture: onCapturePress,
  };

  return (
    <View style={styles.root}>
      <NativeTabs
        backgroundColor={theme.canvas}
        disableTransparentOnScrollEdge
        tintColor={theme.brandLight}
        iconColor={{ default: theme.textMuted, selected: theme.brandLight }}
        labelStyle={{
          default: { color: theme.textMuted },
          selected: { color: theme.brandLight },
        }}
        indicatorColor={theme.card}
      >
        {NATIVE_TABS.map((tab) => (
          <NativeTabs.Trigger
            key={tab.name}
            name={tab.name}
            disabled={tab.name === "capture"}
            listeners={{
              tabPress: listenerMapper[tab.name],
            }}
          >
            <NativeTabs.Trigger.Label>{tab.label}</NativeTabs.Trigger.Label>
            <NativeTabs.Trigger.Icon sf={iconMapper[tab.name]} md="home" />
          </NativeTabs.Trigger>
        ))}
      </NativeTabs>

      <View
        pointerEvents="none"
        style={[
          styles.tabBarBorder,
          {
            bottom: insets.bottom + BottomTabInset,
            backgroundColor: theme.borderSubtle,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  tabBarBorder: {
    position: "absolute",
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
  },
});
