const express = require("express");
const router = express.Router();
const ctrl = require("../config/controllers/orderController");
const { authenticateToken } = require("../middlewares/authMiddleware");

router.get("/", ctrl.getAllOrders);
router.get("/stats", ctrl.getSummaryStats);
router.get("/customer/:customer_id", ctrl.getOrdersByCustomer);
router.get("/:id", ctrl.getOrderById);
router.post("/", authenticateToken, ctrl.createOrder);
router.patch("/:id/status", ctrl.updateOrderStatus);

module.exports = router;
