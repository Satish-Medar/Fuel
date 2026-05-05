const express = require("express");
const router  = express.Router();
const ctrl    = require("../controllers/orderController");

router.get("/",                          ctrl.getAllOrders);
router.get("/stats",                     ctrl.getSummaryStats);
router.get("/:id",                       ctrl.getOrderById);
router.get("/customer/:customer_id",     ctrl.getOrdersByCustomer);
router.post("/",                         ctrl.createOrder);
router.patch("/:id/status",             ctrl.updateOrderStatus);

module.exports = router;