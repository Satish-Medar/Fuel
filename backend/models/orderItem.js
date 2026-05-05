const db = require("../config/db");

const OrderItem = {
  create: (data, callback) => {
    db.query("INSERT INTO order_item SET ?", data, callback);
  },
  getByOrder: (orderId, callback) => {
    db.query("SELECT * FROM order_item WHERE order_id = ?", [orderId], callback);
  }
};

module.exports = OrderItem;