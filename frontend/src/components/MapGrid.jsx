import { useEffect, useRef, useState } from "react";

const CELL_SIZE = 20;

export default function MapGrid({ map, obstacles, waypoints, startPoint, destinationPoint, routePath, unreachablePoints, selectedEntity, selectedTool, busy, onEntitySelect, onCellSelect }) {
  const { width, height } = map.dimensions;
  const [activeCell, setActiveCell] = useState({ x: 0, y: 0 });
  const canvasRef = useRef(null);

  function findEntity(position) {
    const obstacle = obstacles.find(({ position: obstaclePosition, size }) => (
      position.x >= obstaclePosition.x && position.x < obstaclePosition.x + size &&
      position.y >= obstaclePosition.y && position.y < obstaclePosition.y + size
    ));
    if (obstacle) return { kind: "obstacle", ...obstacle };

    const waypoint = waypoints.find(({ position: waypointPosition }) => (
      position.x === waypointPosition.x && position.y === waypointPosition.y
    ));
    return waypoint ? { kind: "waypoint", ...waypoint } : null;
  }

  const activeEntity = findEntity(activeCell);
  const activeStates = [
    activeEntity?.kind === "obstacle" ? "Obstacle" : "",
    activeEntity?.kind === "waypoint" ? `Waypoint ${activeEntity.name}` : "",
    startPoint?.x === activeCell.x && startPoint?.y === activeCell.y ? "Start" : "",
    destinationPoint?.x === activeCell.x && destinationPoint?.y === activeCell.y ? "Destination" : "",
    routePath.some(({ x, y }) => x === activeCell.x && y === activeCell.y) ? "Route" : "",
    unreachablePoints.some(({ x, y }) => x === activeCell.x && y === activeCell.y) ? "Unreachable" : ""
  ].filter(Boolean);
  const activeDescription = `Cell X ${activeCell.x}, Y ${activeCell.y}. ${activeStates.join(". ") || "Free"}.`;

  useEffect(() => {
    setActiveCell(({ x, y }) => ({ x: Math.min(x, width - 1), y: Math.min(y, height - 1) }));
  }, [width, height]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");
    context.fillStyle = "#F7F9F7";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = "#C8D2CE";
    context.lineWidth = 1;
    context.beginPath();
    for (let x = 0; x <= width; x += 1) {
      context.moveTo(x * CELL_SIZE + 0.5, 0);
      context.lineTo(x * CELL_SIZE + 0.5, canvas.height);
    }
    for (let y = 0; y <= height; y += 1) {
      context.moveTo(0, y * CELL_SIZE + 0.5);
      context.lineTo(canvas.width, y * CELL_SIZE + 0.5);
    }
    context.stroke();

    context.fillStyle = "#293239";
    for (const obstacle of obstacles) {
      for (let xOffset = 0; xOffset < obstacle.size; xOffset += 1) {
        for (let yOffset = 0; yOffset < obstacle.size; yOffset += 1) {
          context.fillRect((obstacle.position.x + xOffset) * CELL_SIZE, (obstacle.position.y + yOffset) * CELL_SIZE, CELL_SIZE, CELL_SIZE);
        }
      }
    }
    context.fillStyle = "#3559B8";
    for (const { x, y } of routePath) {
      context.fillRect(x * CELL_SIZE + 2, y * CELL_SIZE + 2, CELL_SIZE - 4, CELL_SIZE - 4);
    }
    for (const waypoint of waypoints) {
      const { x, y } = waypoint.position;
      context.beginPath();
      context.arc(x * CELL_SIZE + CELL_SIZE / 2, y * CELL_SIZE + CELL_SIZE / 2, CELL_SIZE * 0.22, 0, Math.PI * 2);
      context.fillStyle = "#EEF2F0";
      context.fill();
      context.strokeStyle = "#3559B8";
      context.lineWidth = 2;
      context.stroke();
    }
    context.strokeStyle = "#D4573F";
    context.lineWidth = 3;
    for (const { x, y } of unreachablePoints) {
      context.strokeRect(x * CELL_SIZE + 2, y * CELL_SIZE + 2, CELL_SIZE - 4, CELL_SIZE - 4);
    }
    if (startPoint !== null) {
      context.beginPath();
      context.arc(startPoint.x * CELL_SIZE + CELL_SIZE / 2, startPoint.y * CELL_SIZE + CELL_SIZE / 2, CELL_SIZE * 0.28, 0, Math.PI * 2);
      context.fillStyle = "#237A5B";
      context.fill();
    }
    if (destinationPoint !== null) {
      context.save();
      context.translate(destinationPoint.x * CELL_SIZE + CELL_SIZE / 2, destinationPoint.y * CELL_SIZE + CELL_SIZE / 2);
      context.rotate(Math.PI / 4);
      context.fillStyle = "#D4573F";
      context.fillRect(-CELL_SIZE * 0.28, -CELL_SIZE * 0.28, CELL_SIZE * 0.56, CELL_SIZE * 0.56);
      context.restore();
    }
    if (selectedEntity?.kind === "obstacle") {
      const { position, size } = selectedEntity;
      context.strokeStyle = "#EEF2F0";
      context.lineWidth = 3;
      context.strokeRect(position.x * CELL_SIZE + 1.5, position.y * CELL_SIZE + 1.5, size * CELL_SIZE - 3, size * CELL_SIZE - 3);
      context.strokeStyle = "#3559B8";
      context.lineWidth = 2;
      context.strokeRect(position.x * CELL_SIZE + 4, position.y * CELL_SIZE + 4, size * CELL_SIZE - 8, size * CELL_SIZE - 8);
    }
    if (selectedEntity?.kind === "waypoint") {
      const { x, y } = selectedEntity.position;
      context.beginPath();
      context.arc(x * CELL_SIZE + CELL_SIZE / 2, y * CELL_SIZE + CELL_SIZE / 2, CELL_SIZE * 0.38, 0, Math.PI * 2);
      context.strokeStyle = "#D4573F";
      context.lineWidth = 2;
      context.stroke();
    }
    context.strokeStyle = "#D4573F";
    context.lineWidth = 2;
    context.strokeRect(activeCell.x * CELL_SIZE + 1, activeCell.y * CELL_SIZE + 1, CELL_SIZE - 2, CELL_SIZE - 2);
  }, [activeCell, destinationPoint, height, obstacles, routePath, selectedEntity, startPoint, unreachablePoints, waypoints, width]);

  function selectCell(position) {
    setActiveCell(position);
    const entity = findEntity(position);
    if ((selectedTool === "start" || selectedTool === "destination") && entity?.kind !== "obstacle") onCellSelect(position);
    else if (entity) onEntitySelect(entity);
    else onCellSelect(position);
  }

  function handleClick(event) {
    if (busy) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    selectCell({
      x: Math.min(width - 1, Math.floor((event.clientX - bounds.left) * canvasRef.current.width / bounds.width / CELL_SIZE)),
      y: Math.min(height - 1, Math.floor((event.clientY - bounds.top) * canvasRef.current.height / bounds.height / CELL_SIZE))
    });
  }

  function handleKeyDown(event) {
    if (busy) return;
    const moves = {
      ArrowLeft: { x: -1, y: 0 },
      ArrowRight: { x: 1, y: 0 },
      ArrowUp: { x: 0, y: -1 },
      ArrowDown: { x: 0, y: 1 }
    };
    const move = moves[event.key];

    if (move !== undefined) {
      event.preventDefault();
      setActiveCell(({ x, y }) => ({
        x: Math.min(width - 1, Math.max(0, x + move.x)),
        y: Math.min(height - 1, Math.max(0, y + move.y))
      }));
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectCell(activeCell);
    }
  }

  return (
    <section className="map-chart" aria-labelledby="map-chart-title">
      <div className="map-chart-heading">
        <div>
          <p className="eyebrow">Coordinate field</p>
          <h2 id="map-chart-title">Map layout</h2>
        </div>
        <p><code>0,0</code> origin</p>
      </div>

      <div className="map-chart-scroll">
        <div className="map-chart-layout" style={{ "--columns": width, "--rows": height }}>
          <div className="map-axis-corner">Y/X</div>
          <div className="map-axis map-axis-x" aria-hidden="true">
            {Array.from({ length: width }, (_, x) => <span key={x}>{x}</span>)}
          </div>
          <div className="map-axis map-axis-y" aria-hidden="true">
            {Array.from({ length: height }, (_, y) => <span key={y}>{y}</span>)}
          </div>
          <canvas
            ref={canvasRef}
            className="map-grid"
            width={width * CELL_SIZE}
            height={height * CELL_SIZE}
            role="application"
            tabIndex="0"
            aria-label={`${map.name}, ${width} by ${height}. ${selectedTool} tool. ${activeDescription} Use arrow keys to move and Enter to select.`}
            aria-busy={busy}
            onClick={handleClick}
            onKeyDown={handleKeyDown}
          />
        </div>
      </div>
      <p className="visually-hidden" aria-live="polite">{activeDescription}</p>

      <div className="map-legend" aria-label="Map legend">
        <span><i className="legend-free" />Free cell</span>
        <span><i className="legend-obstacle" />Obstacle</span>
        <span><i className="legend-waypoint" />Waypoint</span>
        <span><i className="legend-start" />Start</span>
        <span><i className="legend-destination" />Destination</span>
        <span><i className="legend-route" />Route</span>
        <span><i className="legend-unreachable" />Unreachable</span>
      </div>
    </section>
  );
}
