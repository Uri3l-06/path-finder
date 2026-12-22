async function request(path, options) {
  let response;

  try {
    response = await fetch(path, options);
  } catch {
    throw new Error("Could not reach the Path Finder API");
  }

  const contentType = response.headers.get("content-type") ?? "";
  const body = contentType.includes("application/json") ? await response.json() : null;

  if (response.ok === false) {
    const error = new Error(body?.error?.message ?? `Request failed (${response.status})`);
    error.code = body?.error?.code;
    error.details = body?.error?.details;
    throw error;
  }

  return body;
}

export function formatApiError(error) {
  const details = error.details ? ` ${typeof error.details === "string" ? error.details : JSON.stringify(error.details)}` : "";
  return `${error.code ? `${error.code}: ` : ""}${error.message}${details}`;
}

function get(path) {
  return request(path);
}

function post(path, body) {
  return request(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
}

function put(path, body) {
  return request(path, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
}

function remove(path) {
  return request(path, { method: "DELETE" });
}

export function createMap(data) {
  return post("/api/maps", data);
}

export function getMap(mapId) {
  return get(`/api/maps/${encodeURIComponent(mapId)}`);
}

export function updateMap(id, data) {
  return put(`/api/maps/${encodeURIComponent(id)}`, data);
}

export function deleteMap(id) {
  return remove(`/api/maps/${encodeURIComponent(id)}`);
}

export function getMapObstacles(mapId) {
  return get(`/api/maps/${encodeURIComponent(mapId)}/obstacles`);
}

export function getMapWaypoints(mapId) {
  return get(`/api/maps/${encodeURIComponent(mapId)}/waypoints`);
}

export function createObstacle(data) {
  return post("/api/obstacles", data);
}

export function updateObstacle(id, data) {
  return put(`/api/obstacles/${encodeURIComponent(id)}`, data);
}

export function deleteObstacle(id) {
  return remove(`/api/obstacles/${encodeURIComponent(id)}`);
}

export function createWaypoint(data) {
  return post("/api/waypoints", data);
}

export function updateWaypoint(id, data) {
  return put(`/api/waypoints/${encodeURIComponent(id)}`, data);
}

export function deleteWaypoint(id) {
  return remove(`/api/waypoints/${encodeURIComponent(id)}`);
}

export function analyzeRoute(data) {
  return post("/api/routes/analyze", data);
}

export function createRoute(data) {
  return post("/api/routes", data);
}

export function getRoute(id) {
  return get(`/api/routes/${encodeURIComponent(id)}`);
}

export function updateRoute(id, data) {
  return put(`/api/routes/${encodeURIComponent(id)}`, data);
}

export function deleteRoute(id) {
  return remove(`/api/routes/${encodeURIComponent(id)}`);
}
