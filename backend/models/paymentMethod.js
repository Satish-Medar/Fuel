const db = require("../config/db");

module.exports = {
  getAll: (cb) => db.query("SELECT * FROM payment_method", cb)
};