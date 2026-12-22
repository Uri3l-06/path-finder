import { badRequest } from "../../errors/app.error.js";

export function createStrategyRegistry(initialStrategies = []) {
  const strategies = new Map();

  function register(strategy) {
    const isValid =
      typeof strategy?.name === "string" &&
      typeof strategy?.findPath === "function";

    if (isValid === false) {
      throw badRequest("Pathfinding strategy is invalid");
    }

    strategies.set(strategy.name, strategy);
    return registry;
  }

  function get(name) {
    const strategy = strategies.get(name);

    if (strategy === undefined) {
      throw badRequest(`Pathfinding strategy '${name}' is not registered`);
    }

    return strategy;
  }

  const registry = { register, get };
  initialStrategies.forEach(register);
  return registry;
}
