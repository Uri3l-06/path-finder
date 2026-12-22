import { describe, expect, test } from "@jest/globals";
import {
  findPopularEndpoint,
  summarizeRequests,
  summarizeResponseTimes,
  summarizeStatusCodes
} from "../../src/domain/tracking.statistics.js";

const entries = [
  {
    endpointAccess: "/api/users",
    requestMethod: "GET",
    statusCode: 200,
    requestCount: 2,
    responseTime: { avg: 10.5, min: 8, max: 13 }
  },
  {
    endpointAccess: "/api/users",
    requestMethod: "POST",
    statusCode: 201,
    requestCount: 1,
    responseTime: { avg: 20, min: 20, max: 20 }
  },
  {
    endpointAccess: "/api/maps",
    requestMethod: "GET",
    statusCode: 200,
    requestCount: 3,
    responseTime: { avg: 30, min: 25, max: 40 }
  }
];

describe("Tracking statistics", function () {
  test("returns empty statistics", function () {
    expect(summarizeRequests([])).toEqual({ total_requests: 0, breakdown: {} });
    expect(summarizeResponseTimes([])).toEqual({});
    expect(summarizeStatusCodes([])).toEqual({});
    expect(findPopularEndpoint([])).toEqual({ most_popular: null, request_count: 0 });
  });

  test("groups requests by endpoint and method", function () {
    expect(summarizeRequests(entries)).toEqual({
      total_requests: 6,
      breakdown: {
        "/api/users": { GET: 2, POST: 1 },
        "/api/maps": { GET: 3 }
      }
    });
  });

  test("calculates weighted response times", function () {
    expect(summarizeResponseTimes(entries)).toEqual({
      "/api/users": { avg: 14, min: 8, max: 20 },
      "/api/maps": { avg: 30, min: 25, max: 40 }
    });
  });

  test("counts status codes", function () {
    expect(summarizeStatusCodes(entries)).toEqual({ 200: 5, 201: 1 });
  });

  test("keeps the first endpoint when popularity is tied", function () {
    expect(findPopularEndpoint(entries)).toEqual({
      most_popular: "/api/users",
      request_count: 3
    });
  });

  test("filters entries without requests", function () {
    const invalid = { ...entries[0], requestCount: 0 };
    expect(summarizeRequests([invalid])).toEqual({ total_requests: 0, breakdown: {} });
    expect(summarizeResponseTimes([{ ...invalid, responseTime: null }])).toEqual({});
  });
});
