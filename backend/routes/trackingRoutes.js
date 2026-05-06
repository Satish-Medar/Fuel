const express = require("express");
const router = express.Router();
const ctrl = require("../config/controllers/trackingController");
const { authenticateToken } = require("../middlewares/authMiddleware");

router.get("/", authenticateToken, ctrl.getAllTracking);
router.get("/:order_id", authenticateToken, ctrl.getTracking);
router.patch("/:order_id/location", authenticateToken, ctrl.updateLocation);

module.exports = router;
