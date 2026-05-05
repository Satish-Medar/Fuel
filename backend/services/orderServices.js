const db = require("../config/db");

exports.createFullOrder = (orderData, items, callback) => {
  db.beginTransaction(err => {
    if (err) return callback(err);

    db.query("INSERT INTO orders SET ?", orderData, (err, result) => {
      if (err) return db.rollback(() => callback(err));

      const orderId = result.insertId;

      const orderItems = items.map(item => [
        orderId,
        item.fuel_type_id,
        item.quantity,
        item.unit_price,
        item.amount
      ]);

      db.query(
        "INSERT INTO order_item (order_id, fuel_type_id, quantity, unit_price, amount) VALUES ?",
        [orderItems],
        (err) => {
          if (err) return db.rollback(() => callback(err));

          db.commit(err => {
            if (err) return db.rollback(() => callback(err));
            callback(null, orderId);
          });
        }
      );
    });
  });
};