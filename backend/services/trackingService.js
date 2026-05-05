const db = require("../config/db");

exports.updateTracking = (trackingData) => {
  return new Promise((resolve, reject) => {
    db.query(
      "INSERT INTO delivery_status_history SET ?",
      trackingData,
      (err) => {
        if (err) return reject(err);
        resolve({ message: "Tracking Updated" });
      }
    );
  });
};

exports.getTrackingHistory = (deliveryId) => {
  return new Promise((resolve, reject) => {
    db.query(
      "SELECT * FROM delivery_status_history WHERE delivery_id=? ORDER BY updated_at DESC",
      [deliveryId],
      (err, data) => {
        if (err) return reject(err);
        resolve(data);
      }
    );
  });
};