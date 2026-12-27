import { isNetworkReliable } from "@/services/connectivity";
import * as Network from "expo-network";

jest.mock("expo-network", () => ({
  getNetworkStateAsync: jest.fn(),
}));

describe("isNetworkReliable", () => {
  it("is true when connected and reachable", async () => {
    jest.mocked(Network.getNetworkStateAsync).mockResolvedValue({
      isConnected: true,
      isInternetReachable: true,
    });

    await expect(isNetworkReliable()).resolves.toBe(true);
  });

  it("is false when disconnected", async () => {
    jest.mocked(Network.getNetworkStateAsync).mockResolvedValue({
      isConnected: false,
      isInternetReachable: false,
    });

    await expect(isNetworkReliable()).resolves.toBe(false);
  });

  it("is false when connected but unreachable", async () => {
    jest.mocked(Network.getNetworkStateAsync).mockResolvedValue({
      isConnected: true,
      isInternetReachable: false,
    });

    await expect(isNetworkReliable()).resolves.toBe(false);
  });
});
