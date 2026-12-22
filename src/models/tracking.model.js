import { DataTypes } from "sequelize";

export function createTrackingModel(sequelize) {
  return sequelize.define("Tracking", {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4
    },
    endpointAccess: {
      type: DataTypes.STRING,
      allowNull: false
    },
    requestMethod: {
      type: DataTypes.STRING,
      allowNull: false
    },
    statusCode: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    responseTime: {
      type: DataTypes.JSONB,
      allowNull: false
    },
    requestCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1
    },
    timestamp: {
      type: DataTypes.DATE,
      allowNull: false
    },
    userId: {
      type: DataTypes.STRING,
      allowNull: true
    }
  }, {
    indexes: [{
      unique: true,
      fields: ["endpointAccess", "requestMethod", "statusCode"]
    }]
  });
}
