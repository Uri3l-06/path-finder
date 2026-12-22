function requireMethod(repository, method) {
  if (typeof repository?.[method] !== "function") {
    throw new TypeError(`Repository must implement ${method}()`);
  }
}

export function requireReadable(repository) {
  requireMethod(repository, "findById");
}

export function requireCreatable(repository) {
  requireMethod(repository, "create");
}

export function requireUpdatable(repository) {
  requireMethod(repository, "update");
}

export function requireDeletable(repository) {
  requireMethod(repository, "remove");
}
