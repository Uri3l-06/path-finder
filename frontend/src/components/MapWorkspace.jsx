import { useEffect, useState } from "react";
import {
  analyzeRoute,
  createObstacle,
  createRoute,
  createWaypoint,
  deleteMap,
  deleteObstacle,
  deleteRoute,
  deleteWaypoint,
  formatApiError,
  getMap,
  getMapObstacles,
  getMapWaypoints,
  getRoute,
  updateMap,
  updateObstacle,
  updateRoute,
  updateWaypoint
} from "../api/client.js";
import ControlPanel from "./ControlPanel.jsx";
import MapGrid from "./MapGrid.jsx";
import RouteResult from "./RouteResult.jsx";

export default function MapWorkspace({ mapId, onChangeMap, onMapDeleted }) {
  const [workspace, setWorkspace] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedTool, setSelectedTool] = useState("obstacle");
  const [obstacleSize, setObstacleSize] = useState("1");
  const [waypointName, setWaypointName] = useState("");
  const [startPoint, setStartPoint] = useState(null);
  const [destinationPoint, setDestinationPoint] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [selectedRouteId, setSelectedRouteId] = useState(null);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [isRouteStale, setIsRouteStale] = useState(false);
  const [selectedEntity, setSelectedEntity] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [mapDraft, setMapDraft] = useState(null);
  const [confirmMapDelete, setConfirmMapDelete] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadWorkspace() {
      setWorkspace(null);
      setLoadError("");
      setSelectedEntity(null);
      setAnalysis(null);
      setSelectedRouteId(null);
      setSelectedRoute(null);
      setIsRouteStale(false);
      setStartPoint(null);
      setDestinationPoint(null);

      try {
        const [map, obstacles, waypoints] = await Promise.all([
          getMap(mapId),
          getMapObstacles(mapId),
          getMapWaypoints(mapId)
        ]);
        if (!cancelled) setWorkspace({ map, obstacles, waypoints });
      } catch (requestError) {
        if (!cancelled) setLoadError(formatApiError(requestError));
      }
    }

    loadWorkspace();
    return () => { cancelled = true; };
  }, [mapId]);

  function clearAnalysis() {
    setAnalysis(null);
  }

  function markRouteStale() {
    clearAnalysis();
    if (selectedRouteId !== null) setIsRouteStale(true);
  }

  function clearBlockedRoutePoints(obstacles) {
    const isBlocked = (point) => point !== null && obstacles.some(({ position, size }) => (
      point.x >= position.x && point.x < position.x + size && point.y >= position.y && point.y < position.y + size
    ));
    const cleared = [];
    if (isBlocked(startPoint)) {
      setStartPoint(null);
      cleared.push("Start");
    }
    if (isBlocked(destinationPoint)) {
      setDestinationPoint(null);
      cleared.push("Destination");
    }
    return cleared;
  }

  function clearOutsideRoutePoints(dimensions) {
    const isOutside = (point) => point !== null && (point.x >= dimensions.width || point.y >= dimensions.height);
    const cleared = [];
    if (isOutside(startPoint)) {
      setStartPoint(null);
      cleared.push("Start");
    }
    if (isOutside(destinationPoint)) {
      setDestinationPoint(null);
      cleared.push("Destination");
    }
    return cleared;
  }

  async function refreshSpatialResources() {
    const [obstacles, waypoints] = await Promise.all([
      getMapObstacles(mapId),
      getMapWaypoints(mapId)
    ]);
    setWorkspace((current) => ({ ...current, obstacles, waypoints }));
    return { obstacles, waypoints };
  }

  async function handleCellSelect(position) {
    if (actionLoading) return;
    setSelectedEntity(null);

    if (selectedTool === "start") {
      setStartPoint(position);
      clearAnalysis();
      setActionError("");
      setFeedback(`Start set to X ${position.x}, Y ${position.y}.`);
      return;
    }

    if (selectedTool === "destination") {
      setDestinationPoint(position);
      clearAnalysis();
      setActionError("");
      setFeedback(`Destination set to X ${position.x}, Y ${position.y}.`);
      return;
    }

    const size = Number(obstacleSize);
    if (selectedTool === "obstacle" && (Number.isInteger(size) === false || size <= 0)) {
      setActionError("Obstacle size must be a positive whole number");
      return;
    }
    if (selectedTool === "waypoint" && waypointName.trim() === "") {
      setActionError("Waypoint name is required");
      return;
    }

    setActionLoading(true);
    setActionError("");
    setFeedback("");
    try {
      if (selectedTool === "obstacle") await createObstacle({ mapId, position, size });
      else await createWaypoint({ mapId, position, name: waypointName.trim() });

      const resources = await refreshSpatialResources();
      markRouteStale();
      const clearedPoints = selectedTool === "obstacle" ? clearBlockedRoutePoints(resources.obstacles) : [];
      if (selectedTool === "waypoint") setWaypointName("");
      const message = selectedTool === "obstacle" ? "Obstacle created." : "Waypoint created.";
      setFeedback(clearedPoints.length ? `${message} ${clearedPoints.join(" and ")} cleared because it is blocked.` : message);
    } catch (requestError) {
      setActionError(formatApiError(requestError));
    } finally {
      setActionLoading(false);
    }
  }

  function handleEntitySelect(entity) {
    if (actionLoading) return;
    setSelectedEntity(entity);
    setActionError("");
    setFeedback("");
  }

  async function handleUpdateEntity(entity, draft) {
    if (actionLoading) return false;
    const position = { x: Number(draft.x), y: Number(draft.y) };
    const size = Number(draft.size);
    if (Number.isInteger(position.x) === false || position.x < 0 || Number.isInteger(position.y) === false || position.y < 0 || (entity.kind === "obstacle" && (Number.isInteger(size) === false || size <= 0)) || (entity.kind === "waypoint" && draft.name.trim() === "")) {
      setActionError("Complete the fields with valid values");
      return false;
    }

    setActionLoading(true);
    setActionError("");
    setFeedback("");
    try {
      if (entity.kind === "obstacle") await updateObstacle(entity.id, { position, size });
      else await updateWaypoint(entity.id, { position, name: draft.name.trim() });

      const resources = await refreshSpatialResources();
      const collection = entity.kind === "obstacle" ? resources.obstacles : resources.waypoints;
      const updatedEntity = collection.find(({ id }) => id === entity.id);
      setSelectedEntity(updatedEntity ? { kind: entity.kind, ...updatedEntity } : null);
      markRouteStale();
      const clearedPoints = entity.kind === "obstacle" ? clearBlockedRoutePoints(resources.obstacles) : [];
      const message = entity.kind === "obstacle" ? "Obstacle updated." : "Waypoint updated.";
      setFeedback(clearedPoints.length ? `${message} ${clearedPoints.join(" and ")} cleared because it is blocked.` : message);
      return true;
    } catch (requestError) {
      setActionError(formatApiError(requestError));
      return false;
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDeleteEntity(entity) {
    if (actionLoading) return;
    setActionLoading(true);
    setActionError("");
    setFeedback("");
    try {
      if (entity.kind === "obstacle") await deleteObstacle(entity.id);
      else await deleteWaypoint(entity.id);
      await refreshSpatialResources();
      setSelectedEntity(null);
      markRouteStale();
      setFeedback(entity.kind === "obstacle" ? "Obstacle deleted." : "Waypoint deleted.");
    } catch (requestError) {
      setActionError(formatApiError(requestError));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleAnalyze() {
    if (actionLoading) return;
    if (startPoint === null || destinationPoint === null) {
      setActionError("Select start and destination points");
      return;
    }
    if (workspace.waypoints.length === 0) {
      setActionError("Add at least one waypoint before analyzing");
      return;
    }

    setActionLoading(true);
    setActionError("");
    setFeedback("");
    try {
      setAnalysis(await analyzeRoute({ mapId, startPoint, destinationPoint }));
    } catch (requestError) {
      clearAnalysis();
      setActionError(formatApiError(requestError));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleSaveRoute() {
    if (actionLoading || analysis?.reachable !== true) return;
    setActionLoading(true);
    setActionError("");
    setFeedback("");
    try {
      const route = await createRoute({ mapId, startPoint, destinationPoint });
      setSelectedRoute(route);
      setSelectedRouteId(route.id);
      setIsRouteStale(false);
      setFeedback("Route saved.");
    } catch (requestError) {
      setActionError(formatApiError(requestError));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleOpenRoute(routeId) {
    if (actionLoading || routeId.trim() === "") return;
    setActionLoading(true);
    setActionError("");
    setFeedback("");
    try {
      const route = await getRoute(routeId.trim());
      if (route.mapId !== mapId) {
        setActionError("The route belongs to a different map.");
        return;
      }
      setSelectedRoute(route);
      setSelectedRouteId(route.id);
      setIsRouteStale(true);
      setStartPoint(route.startPoint);
      setDestinationPoint(route.destinationPoint);
      clearAnalysis();
      setFeedback("Saved route loaded as a historical snapshot.");
    } catch (requestError) {
      setActionError(formatApiError(requestError));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleUpdateRoute() {
    if (actionLoading || selectedRouteId === null || analysis?.reachable !== true) return;
    setActionLoading(true);
    setActionError("");
    setFeedback("");
    try {
      const route = await updateRoute(selectedRouteId, { mapId, startPoint, destinationPoint });
      setSelectedRoute(route);
      setIsRouteStale(false);
      setFeedback("Route updated.");
    } catch (requestError) {
      setActionError(formatApiError(requestError));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDeleteRoute() {
    if (actionLoading || selectedRouteId === null) return;
    setActionLoading(true);
    setActionError("");
    setFeedback("");
    try {
      await deleteRoute(selectedRouteId);
      setSelectedRoute(null);
      setSelectedRouteId(null);
      setIsRouteStale(false);
      setFeedback("Route deleted.");
    } catch (requestError) {
      setActionError(formatApiError(requestError));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleMapUpdate(event) {
    event.preventDefault();
    if (actionLoading) return;
    const name = mapDraft.name.trim();
    const width = Number(mapDraft.width);
    const height = Number(mapDraft.height);
    if (name === "" || Number.isInteger(width) === false || width <= 0 || Number.isInteger(height) === false || height <= 0) {
      setActionError("Map name and positive whole-number dimensions are required");
      return;
    }

    setActionLoading(true);
    setActionError("");
    setFeedback("");
    try {
      const updatedMap = await updateMap(mapId, { name, dimensions: { width, height } });
      const [obstacles, waypoints] = await Promise.all([getMapObstacles(mapId), getMapWaypoints(mapId)]);
      const dimensionsChanged = updatedMap.dimensions.width !== workspace.map.dimensions.width || updatedMap.dimensions.height !== workspace.map.dimensions.height;
      setWorkspace({ map: updatedMap, obstacles, waypoints });
      if (dimensionsChanged) markRouteStale();
      setMapDraft(null);
      const clearedPoints = dimensionsChanged ? clearOutsideRoutePoints(updatedMap.dimensions) : [];
      setFeedback(clearedPoints.length ? `Map updated. ${clearedPoints.join(" and ")} cleared because it is outside the map.` : "Map updated.");
    } catch (requestError) {
      setActionError(formatApiError(requestError));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleMapDelete() {
    if (actionLoading) return;
    setActionLoading(true);
    setActionError("");
    try {
      await deleteMap(mapId);
      onMapDeleted();
    } catch (requestError) {
      setActionError(formatApiError(requestError));
      setActionLoading(false);
    }
  }

  if (loadError) {
    return (
      <main className="workspace-shell workspace-status">
        <p className="eyebrow">Map unavailable</p>
        <h1>Could not open map</h1>
        <p className="error-message" role="alert">{loadError}</p>
        <button type="button" onClick={onChangeMap}>Choose another map</button>
      </main>
    );
  }

  if (workspace === null) {
    return <main className="workspace-shell workspace-status" aria-live="polite"><p className="eyebrow">Loading field data</p><h1>Opening map</h1></main>;
  }

  const { map, obstacles, waypoints } = workspace;

  return (
    <main className="workspace-shell">
      <header className="workspace-header">
        <div><p className="eyebrow">Active field</p><h1>{map.name}</h1></div>
        <button type="button" className="secondary-button" onClick={onChangeMap}>Change map</button>
      </header>

      <section className="field-record" aria-label="Loaded map details">
        <p><span>Map ID</span> <code>{map.id}</code></p>
        <p><span>Dimensions</span> <code>{map.dimensions.width} × {map.dimensions.height}</code></p>
        <p><span>Obstacles</span> <code>{obstacles.length}</code></p>
        <p><span>Waypoints</span> <code>{waypoints.length}</code></p>
      </section>

      <section className="map-management" aria-label="Map management">
        {mapDraft ? (
          <form className="map-edit-form" onSubmit={handleMapUpdate}>
            <label>Name<input value={mapDraft.name} onChange={(event) => setMapDraft({ ...mapDraft, name: event.target.value })} disabled={actionLoading} required /></label>
            <label>Width<input type="number" min="1" step="1" value={mapDraft.width} onChange={(event) => setMapDraft({ ...mapDraft, width: event.target.value })} disabled={actionLoading} required /></label>
            <label>Height<input type="number" min="1" step="1" value={mapDraft.height} onChange={(event) => setMapDraft({ ...mapDraft, height: event.target.value })} disabled={actionLoading} required /></label>
            <button type="submit" disabled={actionLoading}>Update map</button>
            <button type="button" className="secondary-button" onClick={() => setMapDraft(null)} disabled={actionLoading}>Cancel</button>
          </form>
        ) : (
          <button type="button" className="secondary-button" onClick={() => setMapDraft({ name: map.name, width: String(map.dimensions.width), height: String(map.dimensions.height) })} disabled={actionLoading}>Edit map</button>
        )}
        {confirmMapDelete ? (
          <div className="confirm-action"><p>Delete this map and its saved routes?</p><button type="button" className="delete-button" onClick={handleMapDelete} disabled={actionLoading}>Confirm delete</button><button type="button" className="secondary-button" onClick={() => setConfirmMapDelete(false)} disabled={actionLoading}>Cancel</button></div>
        ) : <button type="button" className="delete-button" onClick={() => setConfirmMapDelete(true)} disabled={actionLoading}>Delete map</button>}
      </section>

      <div className="workspace-content">
        <MapGrid map={map} obstacles={obstacles} waypoints={waypoints} startPoint={startPoint} destinationPoint={destinationPoint} routePath={analysis?.reachable ? analysis.optimalPath : []} unreachablePoints={analysis?.reachable === false ? analysis.unreachablePoints : []} selectedEntity={selectedEntity} selectedTool={selectedTool} busy={actionLoading} onEntitySelect={handleEntitySelect} onCellSelect={handleCellSelect} />
        <div className="workspace-sidebar">
          <ControlPanel selectedTool={selectedTool} obstacleSize={obstacleSize} waypointName={waypointName} startPoint={startPoint} destinationPoint={destinationPoint} loading={actionLoading} error={actionError} feedback={feedback} selectedEntity={selectedEntity} onToolChange={(tool) => { setSelectedTool(tool); setActionError(""); }} onObstacleSizeChange={setObstacleSize} onWaypointNameChange={setWaypointName} onAnalyze={handleAnalyze} onUpdateEntity={handleUpdateEntity} onDeleteEntity={handleDeleteEntity} />
          <RouteResult analysis={analysis} selectedRoute={selectedRoute} isRouteStale={isRouteStale} loading={actionLoading} onSave={handleSaveRoute} onOpen={handleOpenRoute} onUpdate={handleUpdateRoute} onDelete={handleDeleteRoute} />
        </div>
      </div>
    </main>
  );
}
