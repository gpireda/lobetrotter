import * as Network from "expo-network";

export function useIsNetworkReliable() {
  const state = Network.useNetworkState();

  return Boolean(state.isConnected && state.isInternetReachable);
}
