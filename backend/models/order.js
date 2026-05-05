const db = require("../config/db");

const Order = {
  create: (data, callback) => {
    db.query("INSERT INTO orders SET ?", data, callback);
  },

  getAll: (callback) => {
    db.query("SELECT * FROM orders", callback);
  }
};

module.exports = Order;