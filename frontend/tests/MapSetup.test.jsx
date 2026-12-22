import { beforeEach, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MapSetup from "../src/components/MapSetup.jsx";
import { createMap } from "../src/api/client.js";

vi.mock("../src/api/client.js", async (importOriginal) => ({
  ...await importOriginal(),
  createMap: vi.fn()
}));

beforeEach(() => vi.clearAllMocks());

test("creates a map with validated dimensions and opens it", async () => {
  const user = userEvent.setup();
  const onMapReady = vi.fn();
  createMap.mockResolvedValue({ id: "map-1" });

  render(<MapSetup onMapReady={onMapReady} />);
  await user.type(screen.getByLabelText("Map name"), "Demo map");
  await user.clear(screen.getByLabelText("Width"));
  await user.type(screen.getByLabelText("Width"), "4");
  await user.clear(screen.getByLabelText("Height"));
  await user.type(screen.getByLabelText("Height"), "3");
  await user.click(screen.getByRole("button", { name: "Create map" }));

  expect(createMap).toHaveBeenCalledWith({
    name: "Demo map",
    dimensions: { width: 4, height: 3 }
  });
  expect(onMapReady).toHaveBeenCalledWith("map-1");
});

test("shows an API error without opening a map", async () => {
  const user = userEvent.setup();
  const onMapReady = vi.fn();
  createMap.mockRejectedValue(new Error("Could not reach the Path Finder API"));

  render(<MapSetup onMapReady={onMapReady} />);
  await user.type(screen.getByLabelText("Map name"), "Demo");
  await user.click(screen.getByRole("button", { name: "Create map" }));

  expect(await screen.findByRole("alert")).toHaveProperty(
    "textContent", "Could not reach the Path Finder API"
  );
  expect(onMapReady).not.toHaveBeenCalled();
});
