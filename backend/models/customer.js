const db = require("../config/db");

const Customer = {
  create: (data, callback) => {
    const sql = "INSERT INTO customer SET ?";
    db.query(sql, data, callback);
  },

  getAll: (callback) => {
    db.query("SELECT * FROM customer", callback);
  }
};

module.exports = Customer;