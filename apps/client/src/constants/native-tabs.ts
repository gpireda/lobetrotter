export const NATIVE_TAB_NAMES = ["index", "capture"] as const;

export const NATIVE_TABS = [
  {
    name: "index",
    label: "Notes",
  },
  {
    name: "capture",
    label: "Capture",
  },
] as const;

export type NativeTabName = (typeof NATIVE_TAB_NAMES)[number];

export function getNativeTabCenterRatio(tabName: NativeTabName) {
  const index = NATIVE_TAB_NAMES.indexOf(tabName);
  return (index + 0.5) / NATIVE_TAB_NAMES.length;
}
