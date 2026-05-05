const express = require("express");
const router  = express.Router();
const ctrl    = require("../controllers/paymentController");

router.get("/",                      ctrl.getAllPayments);
router.get("/methods",               ctrl.getPaymentMethods);
router.get("/order/:order_id",       ctrl.getPaymentByOrder);
router.post("/",                     ctrl.createPayment);

module.exports = router;