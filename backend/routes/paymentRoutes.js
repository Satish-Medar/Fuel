const express = require("express");
const router = express.Router();
const ctrl = require("../config/controllers/paymentController");
const { authenticateToken } = require("../middlewares/authMiddleware");

router.get("/", authenticateToken, ctrl.getAllPayments);
router.get("/methods", authenticateToken, ctrl.getPaymentMethods);
router.get("/order/:order_id", authenticateToken, ctrl.getPaymentByOrder);
router.post("/", authenticateToken, ctrl.createPayment);

module.exports = router;
