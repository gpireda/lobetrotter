import {
  getNativeTabCenterRatio,
  NATIVE_TAB_NAMES,
} from "@/constants/native-tabs";

describe("getNativeTabCenterRatio", () => {
  it("centers each current tab from the live tab count", () => {
    expect(NATIVE_TAB_NAMES).toEqual(["index", "capture"]);
    expect(getNativeTabCenterRatio("index")).toBe(0.25);
    expect(getNativeTabCenterRatio("capture")).toBe(0.75);
  });
});
