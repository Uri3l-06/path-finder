import { sequelize } from "../config/database.js";
import { Map, Obstacle, Route, Tracking, User, Waypoint } from "../models/index.js";

function createCrudRepository(model) {
  return {
    create(values, options) {
      return options === undefined ? model.create(values) : model.create(values, options);
    },
    findById(id, options) {
      return options === undefined ? model.findByPk(id) : model.findByPk(id, options);
    },
    update(record, values, options) {
      return options === undefined ? record.update(values) : record.update(values, options);
    },
    remove(record, options) {
      return options === undefined ? record.destroy() : record.destroy(options);
    }
  };
}

export const mapRepository = {
  ...createCrudRepository(Map),
  findWithObstacles(id, options = {}) {
    return Map.findByPk(id, {
      ...options,
      include: [{ model: Obstacle, as: "obstacles" }]
    });
  }
};

export const obstacleRepository = {
  ...createCrudRepository(Obstacle),
  createMany(values, options) {
    return Obstacle.bulkCreate(values, options);
  },
  findByMapId(mapId, options = {}) {
    return Obstacle.findAll({
      ...options,
      where: { mapId },
      order: [["id", "ASC"]]
    });
  },
  removeByMapId(mapId, options = {}) {
    return Obstacle.destroy({ ...options, where: { mapId } });
  }
};

export const waypointRepository = {
  ...createCrudRepository(Waypoint),
  findByMapId(mapId, options = {}) {
    return Waypoint.findAll({
      ...options,
      where: { mapId },
      order: [["id", "ASC"]]
    });
  }
};

export const routeRepository = createCrudRepository(Route);
export const userRepository = createCrudRepository(User);
export const trackingRepository = {
  ...createCrudRepository(Tracking),
  findAggregate({ endpointAccess, requestMethod, statusCode }) {
    return Tracking.findOne({ where: { endpointAccess, requestMethod, statusCode } });
  },
  findAll() {
    return Tracking.findAll({ order: [["id", "ASC"]] });
  }
};

export const transactionManager = {
  run(work) {
    return sequelize.transaction(work);
  }
};
