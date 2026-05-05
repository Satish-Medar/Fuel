const db = require("../config/db");

exports.assignDelivery = (deliveryData) => {
  return new Promise((resolve, reject) => {
    db.query("INSERT INTO delivery SET ?", deliveryData, (err, result) => {
      if (err) return reject(err);

      // Update order status
      db.query(
        "UPDATE orders SET status='OUT_FOR_DELIVERY' WHERE order_id=?",
        [deliveryData.order_id],
        (err) => {
          if (err) return reject(err);
          resolve({ message: "Delivery Assigned" });
        }
      );
    });
  });
};