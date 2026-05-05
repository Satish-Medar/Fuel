const db = require("../config/db");

const Payment = {
  create: (data, callback) => {
    db.query("INSERT INTO payment SET ?", data, callback);
  }
};

module.exports = Payment;