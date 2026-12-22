import { useState } from "react";
import MapSetup from "./components/MapSetup.jsx";
import MapWorkspace from "./components/MapWorkspace.jsx";

export default function App() {
  const [activeMapId, setActiveMapId] = useState(null);
  const [setupFeedback, setSetupFeedback] = useState("");

  function handleMapReady(mapId) {
    setSetupFeedback("");
    setActiveMapId(mapId);
  }

  return activeMapId === null
    ? <MapSetup onMapReady={handleMapReady} feedback={setupFeedback} />
    : <MapWorkspace mapId={activeMapId} onChangeMap={() => setActiveMapId(null)} onMapDeleted={() => { setSetupFeedback("Map deleted successfully."); setActiveMapId(null); }} />;
}
