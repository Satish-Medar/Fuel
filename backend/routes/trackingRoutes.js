const express = require("express");
const router  = express.Router();
const ctrl    = require("../controllers/trackingController");

router.get("/",                      ctrl.getAllTracking);
router.get("/:order_id",             ctrl.getTracking);
router.patch("/:order_id/location", ctrl.updateLocation);

module.exports = router;