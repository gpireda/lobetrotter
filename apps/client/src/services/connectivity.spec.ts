import { useIsNetworkReliable } from "@/services/connectivity";
import { renderHook } from "@testing-library/react-native";
import * as Network from "expo-network";

jest.mock("expo-network", () => ({
  useNetworkState: jest.fn(),
}));

describe("useIsNetworkReliable", () => {
  it("is false before the initial network state resolves", async () => {
    jest.mocked(Network.useNetworkState).mockReturnValue({});

    const { result } = await renderHook(() => useIsNetworkReliable());

    expect(result.current).toBe(false);
  });

  it("is true when connected and reachable", async () => {
    jest.mocked(Network.useNetworkState).mockReturnValue({
      isConnected: true,
      isInternetReachable: true,
    });

    const { result } = await renderHook(() => useIsNetworkReliable());

    expect(result.current).toBe(true);
  });

  it("is false when disconnected", async () => {
    jest.mocked(Network.useNetworkState).mockReturnValue({
      isConnected: false,
      isInternetReachable: false,
    });

    const { result } = await renderHook(() => useIsNetworkReliable());

    expect(result.current).toBe(false);
  });

  it("is false when connected but unreachable", async () => {
    jest.mocked(Network.useNetworkState).mockReturnValue({
      isConnected: true,
      isInternetReachable: false,
    });

    const { result } = await renderHook(() => useIsNetworkReliable());

    expect(result.current).toBe(false);
  });

  it("is false when connected and reachability is unknown", async () => {
    jest.mocked(Network.useNetworkState).mockReturnValue({
      isConnected: true,
      isInternetReachable: undefined,
    });

    const { result } = await renderHook(() => useIsNetworkReliable());

    expect(result.current).toBe(false);
  });

  it("updates when reachability changes", async () => {
    jest.mocked(Network.useNetworkState).mockReturnValue({
      isConnected: false,
      isInternetReachable: false,
    });

    const { result, rerender } = await renderHook(() => useIsNetworkReliable());

    expect(result.current).toBe(false);

    jest.mocked(Network.useNetworkState).mockReturnValue({
      isConnected: true,
      isInternetReachable: true,
    });

    await rerender({});

    expect(result.current).toBe(true);
  });
});
