const express = require("express");
const router  = express.Router();
const ctrl    = require("../controllers/deliveryController");

router.get("/",                       ctrl.getAllDeliveries);
router.get("/persons",                ctrl.getDeliveryPersons);
router.get("/order/:order_id",        ctrl.getDeliveryByOrder);
router.get("/:id/history",            ctrl.getStatusHistory);
router.post("/",                      ctrl.assignDelivery);
router.patch("/:id/status",          ctrl.updateDeliveryStatus);

module.exports = router;