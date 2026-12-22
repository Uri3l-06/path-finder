import { trackingRepository } from "../repositories/sequelize.repositories.js";
import {
  findPopularEndpoint,
  summarizeRequests,
  summarizeResponseTimes,
  summarizeStatusCodes
} from "../domain/tracking.statistics.js";

export function makeTrackingService({ tracking }) {
  async function recordRequest(data) {
    const durationMs = Math.round(data.durationMs);
    const current = await tracking.findAggregate(data);
    const timestamp = new Date();

    if (current === null) {
      return tracking.create({
        endpointAccess: data.endpointAccess,
        requestMethod: data.requestMethod,
        statusCode: data.statusCode,
        responseTime: { avg: durationMs, min: durationMs, max: durationMs },
        requestCount: 1,
        timestamp,
        userId: null
      });
    }

    const requestCount = current.requestCount + 1;
    const responseTime = {
      avg: ((current.responseTime.avg * current.requestCount) + durationMs) / requestCount,
      min: Math.min(current.responseTime.min, durationMs),
      max: Math.max(current.responseTime.max, durationMs)
    };

    await tracking.update(current, { requestCount, responseTime, timestamp });
    return current;
  }

  async function getRequestStats() {
    return summarizeRequests(await tracking.findAll());
  }

  async function getResponseTimeStats() {
    return summarizeResponseTimes(await tracking.findAll());
  }

  async function getStatusCodeStats() {
    return summarizeStatusCodes(await tracking.findAll());
  }

  async function getPopularEndpoint() {
    return findPopularEndpoint(await tracking.findAll());
  }

  return {
    recordRequest,
    getRequestStats,
    getResponseTimeStats,
    getStatusCodeStats,
    getPopularEndpoint
  };
}

const trackingService = makeTrackingService({ tracking: trackingRepository });
export const recordRequest = trackingService.recordRequest;
export const getRequestStats = trackingService.getRequestStats;
export const getResponseTimeStats = trackingService.getResponseTimeStats;
export const getStatusCodeStats = trackingService.getStatusCodeStats;
export const getPopularEndpoint = trackingService.getPopularEndpoint;
