const db = require("../config/db");

const Tracking = {
  addStatus: (data, cb) => {
    db.query("INSERT INTO delivery_status_history SET ?", data, cb);
  },
  getHistory: (deliveryId, cb) => {
    db.query(
      "SELECT * FROM delivery_status_history WHERE delivery_id=? ORDER BY updated_at DESC",
      [deliveryId],
      cb
    );
  }
};

module.exports = Tracking;