const db = require("../config/db");

exports.processPayment = (paymentData) => {
  return new Promise((resolve, reject) => {
    db.query("INSERT INTO payment SET ?", paymentData, (err, result) => {
      if (err) return reject(err);

      // Update order status
      db.query(
        "UPDATE orders SET status='PAID' WHERE order_id=?",
        [paymentData.order_id],
        (err) => {
          if (err) return reject(err);
          resolve({ message: "Payment Successful" });
        }
      );
    });
  });
};