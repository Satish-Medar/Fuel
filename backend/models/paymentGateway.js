const db = require("../config/db");

module.exports = {
  getAll: (cb) => db.query("SELECT * FROM payment_gateway WHERE is_active = 1", cb)
};