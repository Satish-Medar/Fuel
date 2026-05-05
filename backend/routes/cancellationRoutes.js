const express = require("express");
const router  = express.Router();
const ctrl    = require("../controllers/cancelationController");

router.get("/",   ctrl.getAllCancellations);
router.post("/",  ctrl.cancelOrder);

module.exports = router;
