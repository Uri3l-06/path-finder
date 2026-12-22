import { sequelize } from "../config/database.js";
import { createUserModel } from "./user.model.js";
import { createMapModel } from "./map.model.js";
import { createObstacleModel } from "./obstacle.model.js";
import { createWaypointModel } from "./waypoint.model.js";
import { createRouteModel } from "./route.model.js";
import { createTrackingModel } from "./tracking.model.js";

export const User = createUserModel(sequelize);
export const Map = createMapModel(sequelize);
export const Obstacle = createObstacleModel(sequelize);
export const Waypoint = createWaypointModel(sequelize);
export const Route = createRouteModel(sequelize);
export const Tracking = createTrackingModel(sequelize);

Map.hasMany(Obstacle, { foreignKey: "mapId", as: "obstacles", onDelete: "CASCADE" });
Obstacle.belongsTo(Map, { foreignKey: "mapId", as: "map" });
Map.hasMany(Waypoint, { foreignKey: "mapId", as: "waypoints", onDelete: "CASCADE" });
Waypoint.belongsTo(Map, { foreignKey: "mapId", as: "map" });
Map.hasMany(Route, { foreignKey: "mapId", as: "routes", onDelete: "CASCADE" });
Route.belongsTo(Map, { foreignKey: "mapId", as: "map" });

export { sequelize };
