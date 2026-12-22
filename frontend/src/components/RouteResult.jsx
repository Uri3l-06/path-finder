import { useState } from "react";

export default function RouteResult({ analysis, selectedRoute, isRouteStale, loading, onSave, onOpen, onUpdate, onDelete }) {
  const [routeId, setRouteId] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const routeReady = analysis?.reachable === true;

  return (
    <section className={analysis?.reachable === false ? "route-result route-result--unreachable" : "route-result"} aria-live="polite">
      <p className="eyebrow">Route analysis</p>
      {analysis === null ? <p>No current route preview.</p> : analysis.reachable === false ? (
        <>
          <h2>Waypoint unreachable</h2>
          <p>No route can visit every waypoint from the selected start.</p>
          <ul>{analysis.unreachablePoints.map(({ x, y }) => <li key={`${x}:${y}`}><code>{x}, {y}</code></li>)}</ul>
        </>
      ) : (
        <>
          <h2>Route ready</h2>
          <dl>
            <div><dt>Distance</dt><dd>{analysis.distance} steps</dd></div>
            <div><dt>Calculation</dt><dd>{analysis.calculationTimeMs} ms</dd></div>
            <div><dt>Strategy</dt><dd>{analysis.optimizationStrategy}</dd></div>
            <div><dt>Optimal</dt><dd>{analysis.optimal ? "Yes" : "No"}</dd></div>
          </dl>
        </>
      )}

      {selectedRoute ? (
        <div className={isRouteStale ? "route-snapshot is-stale" : "route-snapshot"}>
          <p className="eyebrow">Saved route snapshot</p>
          <p>{isRouteStale ? "Saved route may be outdated. Recalculate before updating." : "Saved route is current for its saved configuration."}</p>
          <p><code>{selectedRoute.id}</code></p>
          <p>{selectedRoute.startPoint.x}, {selectedRoute.startPoint.y} to {selectedRoute.destinationPoint.x}, {selectedRoute.destinationPoint.y}</p>
          <p>{selectedRoute.distance} steps</p>
          {confirmDelete ? (
            <div className="confirm-action"><p>Delete this saved route?</p><button type="button" className="delete-button" onClick={onDelete} disabled={loading}>Confirm delete</button><button type="button" className="secondary-button" onClick={() => setConfirmDelete(false)} disabled={loading}>Cancel</button></div>
          ) : <button type="button" className="delete-button" onClick={() => setConfirmDelete(true)} disabled={loading}>Delete route</button>}
        </div>
      ) : null}

      {routeReady && <button type="button" onClick={selectedRoute ? onUpdate : onSave} disabled={loading}>{selectedRoute ? "Update saved route" : "Save route"}</button>}
      <form className="route-open-form" onSubmit={(event) => { event.preventDefault(); onOpen(routeId); }}>
        <label>Saved route UUID<input className="technical-input" value={routeId} onChange={(event) => setRouteId(event.target.value)} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" disabled={loading} required /></label>
        <button type="submit" className="secondary-button" disabled={loading}>Open route</button>
      </form>
    </section>
  );
}
