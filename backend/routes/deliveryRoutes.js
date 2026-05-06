const express = require("express");
const router = express.Router();
const ctrl = require("../config/controllers/deliveryController");
const { authenticateToken } = require("../middlewares/authMiddleware");

router.get("/", authenticateToken, ctrl.getAllDeliveries);
router.get("/persons", authenticateToken, ctrl.getDeliveryPersons);
router.get("/order/:order_id", authenticateToken, ctrl.getDeliveryByOrder);
router.get("/:id/history", authenticateToken, ctrl.getStatusHistory);
router.post("/", authenticateToken, ctrl.assignDelivery);
router.patch("/:id/status", authenticateToken, ctrl.updateDeliveryStatus);

module.exports = router;