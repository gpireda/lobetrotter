import { NATIVE_TAB_NAMES } from "@/constants/native-tabs";
import { BottomTabInset } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { NativeTabs } from "expo-router/native-tabs";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function AppTabs() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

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
        {NATIVE_TAB_NAMES.map((name) => {
          switch (name) {
            case "index": {
              return (
                <NativeTabs.Trigger key={name} name={name}>
                  <NativeTabs.Trigger.Label>Notes</NativeTabs.Trigger.Label>
                  <NativeTabs.Trigger.Icon sf="house.fill" md="home" />
                </NativeTabs.Trigger>
              );
            }

            case "capture": {
              return (
                <NativeTabs.Trigger key={name} name={name}>
                  <NativeTabs.Trigger.Label>Capture</NativeTabs.Trigger.Label>
                  <NativeTabs.Trigger.Icon sf="mic" md="home" />
                </NativeTabs.Trigger>
              );
            }
          }
        })}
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
