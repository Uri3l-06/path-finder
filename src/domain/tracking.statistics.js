function hasRequests(entry) {
  return Number.isInteger(entry.requestCount) && entry.requestCount > 0;
}

export function summarizeRequests(entries) {
  return entries.filter(hasRequests).reduce((summary, entry) => {
    summary.total_requests += entry.requestCount;
    summary.breakdown[entry.endpointAccess] ??= {};
    summary.breakdown[entry.endpointAccess][entry.requestMethod] =
      (summary.breakdown[entry.endpointAccess][entry.requestMethod] ?? 0) + entry.requestCount;
    return summary;
  }, { total_requests: 0, breakdown: {} });
}

export function summarizeResponseTimes(entries) {
  const grouped = entries
    .filter((entry) => hasRequests(entry) && entry.responseTime !== null)
    .reduce((summary, entry) => {
      const current = summary[entry.endpointAccess] ?? {
        weightedTotal: 0,
        requestCount: 0,
        min: Infinity,
        max: -Infinity
      };
      current.weightedTotal += entry.responseTime.avg * entry.requestCount;
      current.requestCount += entry.requestCount;
      current.min = Math.min(current.min, entry.responseTime.min);
      current.max = Math.max(current.max, entry.responseTime.max);
      summary[entry.endpointAccess] = current;
      return summary;
    }, {});

  return Object.entries(grouped)
    .map(([endpoint, values]) => [endpoint, {
      avg: Math.round(values.weightedTotal / values.requestCount),
      min: values.min,
      max: values.max
    }])
    .reduce((summary, [endpoint, responseTime]) => {
      summary[endpoint] = responseTime;
      return summary;
    }, {});
}

export function summarizeStatusCodes(entries) {
  return entries.filter(hasRequests).reduce((summary, entry) => {
    summary[entry.statusCode] = (summary[entry.statusCode] ?? 0) + entry.requestCount;
    return summary;
  }, {});
}

export function findPopularEndpoint(entries) {
  const endpointCounts = entries.filter(hasRequests).reduce((summary, entry) => {
    summary[entry.endpointAccess] = (summary[entry.endpointAccess] ?? 0) + entry.requestCount;
    return summary;
  }, {});

  return Object.entries(endpointCounts).reduce((popular, [endpoint, requestCount]) => (
    requestCount > popular.request_count
      ? { most_popular: endpoint, request_count: requestCount }
      : popular
  ), { most_popular: null, request_count: 0 });
}
