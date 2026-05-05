const db = require("../config/db");

const Delivery = {
  assign: (data, callback) => {
    db.query("INSERT INTO delivery SET ?", data, callback);
  }
};

module.exports = Delivery;