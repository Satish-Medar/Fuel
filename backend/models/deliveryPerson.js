const db = require("../config/db");

const DeliveryPerson = {
  getAll: (cb) => db.query("SELECT * FROM delivery_person WHERE is_active=1", cb)
};

module.exports = DeliveryPerson;