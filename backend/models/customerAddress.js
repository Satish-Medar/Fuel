const db = require("../config/db");

module.exports = {
  add: (data, cb) => db.query("INSERT INTO customer_address SET ?", data, cb),
  getByCustomer: (id, cb) =>
    db.query("SELECT * FROM customer_address WHERE customer_id=?", [id], cb)
};