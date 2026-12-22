import { beforeEach, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MapWorkspace from "../src/components/MapWorkspace.jsx";
import {
  analyzeRoute, createObstacle, createWaypoint, getMap, getMapObstacles,
  getMapWaypoints
} from "../src/api/client.js";

vi.mock("../src/api/client.js", async (importOriginal) => ({
  ...await importOriginal(),
  analyzeRoute: vi.fn(),
  createObstacle: vi.fn(),
  createWaypoint: vi.fn(),
  getMap: vi.fn(),
  getMapObstacles: vi.fn(),
  getMapWaypoints: vi.fn()
}));

const mapId = "map-1";
let obstacles;
let waypoints;

beforeEach(() => {
  vi.clearAllMocks();
  obstacles = [];
  waypoints = [];
  getMap.mockResolvedValue({
    id: mapId, name: "Demo field", dimensions: { width: 3, height: 3 }
  });
  getMapObstacles.mockImplementation(async () => obstacles);
  getMapWaypoints.mockImplementation(async () => waypoints);
  createObstacle.mockImplementation(async ({ position, size }) => {
    obstacles = [...obstacles, { id: "obstacle-1", mapId, position, size }];
  });
  createWaypoint.mockImplementation(async ({ position, name }) => {
    waypoints = [...waypoints, { id: "waypoint-1", mapId, position, name }];
  });
  analyzeRoute.mockResolvedValue({
    valid: true, reachable: true, optimal: true,
    optimizationStrategy: "permutations", distance: 4,
    calculationTimeMs: 0.5, optimalPath: [{ x: 0, y: 0 }, { x: 2, y: 2 }],
    unreachablePoints: []
  });
});

test("places an obstacle and waypoint, analyzes a route, and shows the result", async () => {
  const user = userEvent.setup();
  render(<MapWorkspace mapId={mapId} onChangeMap={vi.fn()} onMapDeleted={vi.fn()} />);

  const grid = await screen.findByRole("application");
  fireEvent.keyDown(grid, { key: "ArrowRight" });
  fireEvent.keyDown(grid, { key: "Enter" });
  await screen.findByText("Obstacle created.");
  expect(createObstacle).toHaveBeenCalledWith({
    mapId, position: { x: 1, y: 0 }, size: 1
  });

  await user.click(screen.getByRole("button", { name: "Waypoint" }));
  await user.type(screen.getByLabelText("Waypoint name"), "Stop");
  fireEvent.keyDown(grid, { key: "ArrowDown" });
  fireEvent.keyDown(grid, { key: "Enter" });
  await screen.findByText("Waypoint created.");
  expect(createWaypoint).toHaveBeenCalledWith({
    mapId, position: { x: 1, y: 1 }, name: "Stop"
  });

  await user.click(screen.getByRole("button", { name: "Start" }));
  fireEvent.keyDown(grid, { key: "ArrowLeft" });
  fireEvent.keyDown(grid, { key: "ArrowUp" });
  fireEvent.keyDown(grid, { key: "Enter" });

  await user.click(screen.getByRole("button", { name: "Destination" }));
  fireEvent.keyDown(grid, { key: "ArrowRight" });
  fireEvent.keyDown(grid, { key: "ArrowRight" });
  fireEvent.keyDown(grid, { key: "ArrowDown" });
  fireEvent.keyDown(grid, { key: "ArrowDown" });
  fireEvent.keyDown(grid, { key: "Enter" });

  await user.click(screen.getByRole("button", { name: "Analyze route" }));
  await waitFor(() => expect(analyzeRoute).toHaveBeenCalledWith({
    mapId,
    startPoint: { x: 0, y: 0 },
    destinationPoint: { x: 2, y: 2 }
  }));
  expect(await screen.findByRole("heading", { name: "Route ready" })).toBeTruthy();
  expect(screen.getByText("4 steps")).toBeTruthy();
  expect(screen.getByText("permutations")).toBeTruthy();
});

test("shows a map-loading API failure", async () => {
  getMap.mockRejectedValue(new Error("Could not reach the Path Finder API"));
  render(<MapWorkspace mapId={mapId} onChangeMap={vi.fn()} onMapDeleted={vi.fn()} />);

  expect(await screen.findByRole("heading", { name: "Could not open map" })).toBeTruthy();
  expect(screen.getByRole("alert").textContent).toBe("Could not reach the Path Finder API");
});
