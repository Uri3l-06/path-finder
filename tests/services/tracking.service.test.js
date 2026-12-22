import { describe, expect, jest, test } from "@jest/globals";
import { makeTrackingService } from "../../src/services/tracking.service.js";

function setup(current = null) {
  const tracking = {
    findAggregate: jest.fn().mockResolvedValue(current),
    create: jest.fn(async (values) => values),
    update: jest.fn(async (record, values) => Object.assign(record, values)),
    findAll: jest.fn().mockResolvedValue([])
  };
  return { tracking, service: makeTrackingService({ tracking }) };
}

const request = {
  endpointAccess: "/api/users/:id",
  requestMethod: "GET",
  statusCode: 200,
  durationMs: 50.4
};

describe("Tracking service", function () {
  test("creates the first request aggregate", async function () {
    const { tracking, service } = setup();
    const result = await service.recordRequest(request);

    expect(result).toMatchObject({
      endpointAccess: "/api/users/:id",
      requestMethod: "GET",
      statusCode: 200,
      responseTime: { avg: 50, min: 50, max: 50 },
      requestCount: 1,
      userId: null
    });
    expect(result.timestamp).toBeInstanceOf(Date);
    expect(tracking.create).toHaveBeenCalledTimes(1);
  });

  test("updates count, response times and timestamp", async function () {
    const oldTimestamp = new Date("2024-01-01T00:00:00.000Z");
    const current = {
      requestCount: 2,
      responseTime: { avg: 40.25, min: 20, max: 60 },
      timestamp: oldTimestamp
    };
    const { tracking, service } = setup(current);
    await service.recordRequest({ ...request, durationMs: 81.2 });

    expect(current.requestCount).toBe(3);
    expect(current.responseTime).toEqual({
      avg: ((40.25 * 2) + 81) / 3,
      min: 20,
      max: 81
    });
    expect(current.timestamp.getTime()).toBeGreaterThan(oldTimestamp.getTime());
    expect(tracking.update).toHaveBeenCalledWith(current, expect.any(Object));
  });

  test("uses method and status as part of the aggregate search", async function () {
    const { tracking, service } = setup();
    await service.recordRequest({ ...request, requestMethod: "POST", statusCode: 404 });

    expect(tracking.findAggregate).toHaveBeenCalledWith(expect.objectContaining({
      requestMethod: "POST",
      statusCode: 404
    }));
  });

  test("returns the four statistics from stored entries", async function () {
    const { tracking, service } = setup();
    tracking.findAll.mockResolvedValue([{
      endpointAccess: "/api/users",
      requestMethod: "GET",
      statusCode: 200,
      requestCount: 2,
      responseTime: { avg: 12.5, min: 10, max: 15 }
    }]);

    await expect(service.getRequestStats()).resolves.toEqual({
      total_requests: 2,
      breakdown: { "/api/users": { GET: 2 } }
    });
    await expect(service.getResponseTimeStats()).resolves.toEqual({
      "/api/users": { avg: 13, min: 10, max: 15 }
    });
    await expect(service.getStatusCodeStats()).resolves.toEqual({ 200: 2 });
    await expect(service.getPopularEndpoint()).resolves.toEqual({
      most_popular: "/api/users",
      request_count: 2
    });
    expect(tracking.findAll).toHaveBeenCalledTimes(4);
  });
});
