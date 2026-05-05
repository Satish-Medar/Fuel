const db = require("../config/db");

module.exports = {
  cancel: (data, cb) => db.query("INSERT INTO cancellation SET ?", data, cb)
};