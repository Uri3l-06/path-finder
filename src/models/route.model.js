import { DataTypes } from "sequelize";

export function createRouteModel(sequelize) {
  const Route = sequelize.define("Route", {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4
    },
    mapId: {
      type: DataTypes.UUID,
      allowNull: false
    },
    startX: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    startY: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    destinationX: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    destinationY: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    optimizedPath: {
      type: DataTypes.JSONB,
      allowNull: false
    },
    distance: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    duration: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    calculationTimeMs: {
      type: DataTypes.FLOAT,
      allowNull: false
    }
  });

  return Route;
}
