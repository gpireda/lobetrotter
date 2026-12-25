import { Tags } from "@/components/media-card/tags";
import { render, screen } from "@testing-library/react-native";

describe("Tags", () => {
  it("renders nothing when the list is empty", async () => {
    const view = await render(<Tags tags={[]} />);

    expect(view.toJSON()).toBeNull();
  });

  it("renders each tag", async () => {
    await render(<Tags tags={["sample-1", "sample-2"]} />);

    expect(screen.getByText("sample-1")).toBeOnTheScreen();
    expect(screen.getByText("sample-2")).toBeOnTheScreen();
  });
});
