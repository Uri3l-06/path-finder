import { useState } from "react";
import { createMap, formatApiError } from "../api/client.js";

export default function MapSetup({ onMapReady, feedback }) {
  const [name, setName] = useState("");
  const [width, setWidth] = useState("20");
  const [height, setHeight] = useState("20");
  const [mapId, setMapId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleCreate(event) {
    event.preventDefault();
    setLoading(true);
    setError("");

    const trimmedName = name.trim();
    const numericWidth = Number(width);
    const numericHeight = Number(height);
    if (trimmedName === "" || Number.isInteger(numericWidth) === false || numericWidth <= 0 || Number.isInteger(numericHeight) === false || numericHeight <= 0) {
      setError("Map name and positive whole-number dimensions are required");
      setLoading(false);
      return;
    }

    try {
      const map = await createMap({
        name: trimmedName,
        dimensions: { width: numericWidth, height: numericHeight }
      });
      onMapReady(map.id);
    } catch (requestError) {
      setError(formatApiError(requestError));
    } finally {
      setLoading(false);
    }
  }

  function handleOpen(event) {
    event.preventDefault();
    setError("");
    onMapReady(mapId.trim());
  }

  return (
    <main className="setup-shell">
      <header className="setup-heading">
        <p className="eyebrow">Coordinate route planner</p>
        <h1>PATH FINDER</h1>
        <p>Set a field, place constraints, then trace a route.</p>
      </header>

      <section className="setup-board" aria-label="Map setup">
        <form className="setup-section" onSubmit={handleCreate}>
          <div className="section-label"><span>01</span> Create map</div>
          <label>
            Map name
            <input value={name} onChange={(event) => setName(event.target.value)} required />
          </label>
          <div className="dimension-fields">
            <label>
              Width
              <input type="number" min="1" step="1" value={width} onChange={(event) => setWidth(event.target.value)} required />
            </label>
            <label>
              Height
              <input type="number" min="1" step="1" value={height} onChange={(event) => setHeight(event.target.value)} required />
            </label>
          </div>
          <p className="field-note">Positive whole-number dimensions.</p>
          <button type="submit" disabled={loading}>{loading ? "Creating map..." : "Create map"}</button>
        </form>

        <form className="setup-section" onSubmit={handleOpen}>
          <div className="section-label"><span>02</span> Open existing map</div>
          <label>
            Map UUID
            <input
              className="technical-input"
              value={mapId}
              onChange={(event) => setMapId(event.target.value)}
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              required
            />
          </label>
          <p className="field-note">Enter a map ID. Map listing is not available.</p>
          <button type="submit" className="secondary-button" disabled={loading}>Open map</button>
        </form>
      </section>

      {feedback && <p className="panel-success" aria-live="polite">{feedback}</p>}
      {error && <p className="error-message" role="alert">{error}</p>}
    </main>
  );
}
