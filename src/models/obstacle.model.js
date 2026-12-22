import { DataTypes } from "sequelize";

export function createObstacleModel(sequelize) {
  const Obstacle = sequelize.define("Obstacle", {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4
    },
    mapId: {
      type: DataTypes.UUID,
      allowNull: false
    },
    x: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    y: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    size: {
      type: DataTypes.INTEGER,
      allowNull: false
    }
  });

  return Obstacle;
}
