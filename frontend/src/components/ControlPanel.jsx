import { useEffect, useState } from "react";

function createDraft(entity) {
  if (entity === null) return null;
  return {
    x: entity.position.x,
    y: entity.position.y,
    size: entity.size,
    name: entity.name
  };
}

export default function ControlPanel({
  selectedTool,
  obstacleSize,
  waypointName,
  startPoint,
  destinationPoint,
  loading,
  error,
  feedback,
  selectedEntity,
  onToolChange,
  onObstacleSizeChange,
  onWaypointNameChange,
  onAnalyze,
  onUpdateEntity,
  onDeleteEntity
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(null);

  useEffect(() => {
    setEditing(false);
    setDraft(createDraft(selectedEntity));
  }, [selectedEntity]);

  async function handleUpdate(event) {
    event.preventDefault();
    if (await onUpdateEntity(selectedEntity, draft)) setEditing(false);
  }

  return (
    <aside className="control-panel" aria-label="Placement controls">
      <p className="eyebrow">Placement tool</p>
      <div className="tool-options">
        <button
          type="button"
          className={selectedTool === "obstacle" ? "tool-button is-active" : "tool-button"}
          onClick={() => onToolChange("obstacle")}
          aria-pressed={selectedTool === "obstacle"}
          disabled={loading}
        >
          Obstacle
        </button>
        <button
          type="button"
          className={selectedTool === "waypoint" ? "tool-button is-active" : "tool-button"}
          onClick={() => onToolChange("waypoint")}
          aria-pressed={selectedTool === "waypoint"}
          disabled={loading}
        >
          Waypoint
        </button>
        <button
          type="button"
          className={selectedTool === "start" ? "tool-button is-active" : "tool-button"}
          onClick={() => onToolChange("start")}
          aria-pressed={selectedTool === "start"}
          disabled={loading}
        >
          Start
        </button>
        <button
          type="button"
          className={selectedTool === "destination" ? "tool-button is-active" : "tool-button"}
          onClick={() => onToolChange("destination")}
          aria-pressed={selectedTool === "destination"}
          disabled={loading}
        >
          Destination
        </button>
      </div>

      {selectedTool === "obstacle" ? (
        <label>
          Obstacle size
          <input
            type="number"
            min="1"
            step="1"
            value={obstacleSize}
            onChange={(event) => onObstacleSizeChange(event.target.value)}
            disabled={loading}
          />
        </label>
      ) : selectedTool === "waypoint" ? (
        <label>
          Waypoint name
          <input
            value={waypointName}
            onChange={(event) => onWaypointNameChange(event.target.value)}
            disabled={loading}
            required
          />
        </label>
      ) : null}

      {selectedEntity && (
        <section className="selected-entity" aria-label={`Selected ${selectedEntity.kind}`}>
          <p className="eyebrow">Selected {selectedEntity.kind}</p>
          {editing ? (
            <form onSubmit={handleUpdate}>
              <div className="entity-position">
                <label>X<input type="number" min="0" step="1" value={draft.x} onChange={(event) => setDraft({ ...draft, x: event.target.value })} disabled={loading} required /></label>
                <label>Y<input type="number" min="0" step="1" value={draft.y} onChange={(event) => setDraft({ ...draft, y: event.target.value })} disabled={loading} required /></label>
              </div>
              {selectedEntity.kind === "obstacle" ? (
                <label>Size<input type="number" min="1" step="1" value={draft.size} onChange={(event) => setDraft({ ...draft, size: event.target.value })} disabled={loading} required /></label>
              ) : (
                <label>Name<input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} disabled={loading} required /></label>
              )}
              <div className="entity-actions">
                <button type="submit" disabled={loading}>Save changes</button>
                <button type="button" className="secondary-button" onClick={() => { setDraft(createDraft(selectedEntity)); setEditing(false); }} disabled={loading}>Cancel</button>
              </div>
            </form>
          ) : (
            <>
              {selectedEntity.kind === "waypoint" && <p>Name <strong>{selectedEntity.name}</strong></p>}
              <p>Position <code>{selectedEntity.position.x}, {selectedEntity.position.y}</code></p>
              {selectedEntity.kind === "obstacle" && <p>Size <code>{selectedEntity.size}</code></p>}
              <div className="entity-actions">
                <button type="button" className="secondary-button" onClick={() => setEditing(true)} disabled={loading}>Edit</button>
                <button type="button" className="delete-button" onClick={() => onDeleteEntity(selectedEntity)} disabled={loading}>Delete</button>
              </div>
            </>
          )}
        </section>
      )}

      <div className="point-record" aria-label="Selected route points">
        <p>Start <code>{startPoint ? `${startPoint.x}, ${startPoint.y}` : "not set"}</code></p>
        <p>Destination <code>{destinationPoint ? `${destinationPoint.x}, ${destinationPoint.y}` : "not set"}</code></p>
      </div>
      <button type="button" onClick={onAnalyze} disabled={loading}>Analyze route</button>
      <p className="field-note">Select a cell in the coordinate field.</p>
      {loading && <p className="panel-status" aria-live="polite">Working...</p>}
      {feedback && <p className="panel-success" aria-live="polite">{feedback}</p>}
      {error && <p className="error-message panel-error" role="alert">{error}</p>}
    </aside>
  );
}
