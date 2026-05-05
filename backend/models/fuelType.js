const db = require("../config/db");

const FuelType = {
  create: (data, callback) => {
    db.query("INSERT INTO fuel_type SET ?", data, callback);
  },
  getAll: (callback) => {
    db.query("SELECT * FROM fuel_type WHERE is_active = 1", callback);
  }
};

module.exports = FuelType;