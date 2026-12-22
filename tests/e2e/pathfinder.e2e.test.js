import { afterAll, afterEach, beforeAll, describe, expect, test } from "@jest/globals";

import { assertE2eDatabaseSafety } from "../support/e2e-database-guard.js";

let app;
let sequelize;
let server;
let baseUrl;
let connectionVerified = false;

function assertConfiguredDatabase() {
  assertE2eDatabaseSafety({
    consent: process.env.PATH_FINDER_E2E_ALLOW_DESTRUCTIVE,
    nodeEnv: process.env.NODE_ENV,
    host: sequelize.config.host,
    port: sequelize.config.port,
    database: sequelize.config.database,
    user: sequelize.config.username,
    password: sequelize.config.password
  });
}

async function assertConnectedDatabase() {
  assertConfiguredDatabase();
  const [rows] = await sequelize.query("SELECT current_database() AS database, current_user AS username");
  assertE2eDatabaseSafety({
    consent: process.env.PATH_FINDER_E2E_ALLOW_DESTRUCTIVE,
    nodeEnv: process.env.NODE_ENV,
    host: sequelize.config.host,
    port: sequelize.config.port,
    database: sequelize.config.database,
    user: sequelize.config.username,
    password: sequelize.config.password,
    actualDatabase: rows[0].database,
    actualUser: rows[0].username
  });
}


beforeAll(async function () {
  ({ app } = await import("../../src/app.js"));
  ({ sequelize } = await import("../../src/models/index.js"));
  const { logger } = await import("../../src/config/logger.js");
  logger.silent = true;

  assertConfiguredDatabase();
  await sequelize.authenticate();
  await assertConnectedDatabase();
  await sequelize.sync({ force: true });
  connectionVerified = true;
  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

afterEach(async function () {
  if (connectionVerified === false) return;
  await assertConnectedDatabase();

  await new Promise((resolve) => setTimeout(resolve, 20));
  await sequelize.truncate({ cascade: true, restartIdentity: true });
});

afterAll(async function () {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
  if (sequelize) await sequelize.close();
});

describe("Path Finder E2E", function () {
  test("runs user CRUD", async function () {
    let response = await fetch(`${baseUrl}/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: " Demo ",
        email: " DEMO@EXAMPLE.COM "
      })
    });
    expect(response.status).toBe(201);
    const user = await response.json();
    expect(user).toMatchObject({
      username: "Demo",
      email: "demo@example.com"
    });

    response = await fetch(`${baseUrl}/users/${user.id}`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(user);

    response = await fetch(`${baseUrl}/users/${user.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: " Karla ",
        email: " KARLA@EXAMPLE.COM "
      })
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      username: "Karla",
      email: "karla@example.com"
    });

    response = await fetch(`${baseUrl}/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "Valery",
        email: "karla@example.com"
      })
    });
    expect(response.status).toBe(409);

    response = await fetch(`${baseUrl}/users/${user.id}`, { method: "DELETE" });
    expect(response.status).toBe(204);

    response = await fetch(`${baseUrl}/users/${user.id}`);
    expect(response.status).toBe(404);
    expect((await response.json()).error.code).toBe("NOT_FOUND");
  });

  test("creates and resizes a map", async function () {
    let response = await fetch(`${baseUrl}/maps`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Resize map",
        dimensions: { width: 20, height: 20 },
        obstacles: [{ x: 17, y: 4, size: 1 }]
      })
    });
    expect(response.status).toBe(201);
    const map = await response.json();

    response = await fetch(`${baseUrl}/maps/${map.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Resized map",
        dimensions: { width: 23, height: 23 }
      })
    });
    expect(response.status).toBe(200);
    expect((await response.json()).dimensions).toEqual({ width: 23, height: 23 });

    response = await fetch(`${baseUrl}/maps/${map.id}/obstacles`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([
      expect.objectContaining({ position: { x: 17, y: 4 }, size: 1 })
    ]);
  });

  test("validates obstacles and waypoints", async function () {
    let response = await fetch(`${baseUrl}/maps`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Spatial map",
        dimensions: { width: 10, height: 10 }
      })
    });
    expect(response.status).toBe(201);
    const map = await response.json();

    response = await fetch(`${baseUrl}/obstacles`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mapId: map.id,
        position: { x: 1, y: 1 },
        size: 2
      })
    });
    expect(response.status).toBe(201);
    const obstacle = await response.json();

    response = await fetch(`${baseUrl}/waypoints`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mapId: map.id,
        position: { x: 5, y: 5 },
        name: "Miriam's house"
      })
    });
    expect(response.status).toBe(201);
    const waypoint = await response.json();

    response = await fetch(`${baseUrl}/obstacles/${obstacle.id}`);
    expect(response.status).toBe(200);
    expect((await response.json()).position).toEqual({ x: 1, y: 1 });

    response = await fetch(`${baseUrl}/waypoints/${waypoint.id}`);
    expect(response.status).toBe(200);
    expect((await response.json()).name).toBe("Miriam's house");

    response = await fetch(`${baseUrl}/waypoints`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mapId: map.id,
        position: { x: 1, y: 1 },
        name: "Demo point"
      })
    });
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("VALIDATION_ERROR");

    response = await fetch(`${baseUrl}/obstacles`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mapId: map.id,
        position: { x: 5, y: 5 },
        size: 1
      })
    });
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("VALIDATION_ERROR");
  });

  test("calculates and persists routes", async function () {
    let response = await fetch(`${baseUrl}/maps`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Route map",
        dimensions: { width: 6, height: 6 }
      })
    });
    expect(response.status).toBe(201);
    const map = await response.json();

    response = await fetch(`${baseUrl}/waypoints`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mapId: map.id,
        position: { x: 2, y: 0 },
        name: "Valery's house"
      })
    });
    expect(response.status).toBe(201);

    const routeInput = {
      mapId: map.id,
      startPoint: { x: 0, y: 0 },
      destinationPoint: { x: 4, y: 0 }
    };
    response = await fetch(`${baseUrl}/routes/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(routeInput)
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      valid: true,
      reachable: true,
      distance: 4
    });

    response = await fetch(`${baseUrl}/routes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(routeInput)
    });
    expect(response.status).toBe(201);
    const route = await response.json();
    expect(route.optimizedPath[0]).toEqual(routeInput.startPoint);
    expect(route.optimizedPath.at(-1)).toEqual(routeInput.destinationPoint);
    expect(route.optimizedPath).toContainEqual({ x: 2, y: 0 });
    expect(route.distance).toBe(route.optimizedPath.length - 1);

    response = await fetch(`${baseUrl}/routes/${route.id}`);
    expect(response.status).toBe(200);
    expect((await response.json()).id).toBe(route.id);

    response = await fetch(`${baseUrl}/maps`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Blocked route map",
        dimensions: { width: 3, height: 3 }
      })
    });
    expect(response.status).toBe(201);
    const blockedMap = await response.json();

    for (const y of [0, 1, 2]) {
      response = await fetch(`${baseUrl}/obstacles`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mapId: blockedMap.id,
          position: { x: 1, y },
          size: 1
        })
      });
      expect(response.status).toBe(201);
    }
    response = await fetch(`${baseUrl}/waypoints`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mapId: blockedMap.id,
        position: { x: 0, y: 2 },
        name: "Miriam's house"
      })
    });
    expect(response.status).toBe(201);

    response = await fetch(`${baseUrl}/routes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mapId: blockedMap.id,
        startPoint: { x: 0, y: 0 },
        destinationPoint: { x: 2, y: 2 }
      })
    });
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("VALIDATION_ERROR");
  });

  test("returns 400 for malformed nested input and invalid JSON", async function () {
    async function post(path, body) {
      return fetch(`${baseUrl}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
    }

    for (const input of [
      { name: "Invalid", dimensions: { width: 3, height: 3 }, connections: [null] },
      { name: "Invalid", dimensions: { width: 3, height: 3 }, obstacles: [null] }
    ]) {
      const response = await post("/maps", input);
      expect(response.status).toBe(400);
      expect((await response.json()).error.code).toBe("VALIDATION_ERROR");
    }

    const created = await post("/maps", {
      name: "Validation map", dimensions: { width: 3, height: 3 }
    });
    expect(created.status).toBe(201);
    const map = await created.json();

    for (const [path, body] of [
      ["/obstacles", { mapId: map.id, position: null, size: 1 }],
      ["/waypoints", { mapId: map.id, position: [], name: "Stop" }]
    ]) {
      const response = await post(path, body);
      expect(response.status).toBe(400);
      expect((await response.json()).error.code).toBe("VALIDATION_ERROR");
    }

    const invalidJson = await fetch(`${baseUrl}/maps`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{invalid"
    });
    expect(invalidJson.status).toBe(400);
    expect((await invalidJson.json()).error).toMatchObject({
      code: "VALIDATION_ERROR", message: "Invalid JSON body"
    });
  });

  test("deletes map children through cascade", async function () {
    let response = await fetch(`${baseUrl}/maps`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Cascade map",
        dimensions: { width: 6, height: 6 }
      })
    });
    expect(response.status).toBe(201);
    const map = await response.json();

    response = await fetch(`${baseUrl}/obstacles`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mapId: map.id,
        position: { x: 1, y: 1 },
        size: 1
      })
    });
    const obstacle = await response.json();

    response = await fetch(`${baseUrl}/waypoints`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mapId: map.id,
        position: { x: 2, y: 0 },
        name: "Karla's house"
      })
    });
    const waypoint = await response.json();

    response = await fetch(`${baseUrl}/routes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mapId: map.id,
        startPoint: { x: 0, y: 0 },
        destinationPoint: { x: 4, y: 0 }
      })
    });
    expect(response.status).toBe(201);
    const route = await response.json();

    response = await fetch(`${baseUrl}/maps/${map.id}`, { method: "DELETE" });
    expect(response.status).toBe(204);

    for (const path of [
      `/maps/${map.id}`,
      `/obstacles/${obstacle.id}`,
      `/waypoints/${waypoint.id}`,
      `/routes/${route.id}`
    ]) {
      response = await fetch(`${baseUrl}${path}`);
      expect(response.status).toBe(404);
    }
  });
});
