const express = require("express");
const router  = express.Router();
const ctrl    = require("../controllers/fuelController");

router.get("/",        ctrl.getAllFuelTypes);
router.get("/:id",     ctrl.getFuelTypeById);
router.post("/",       ctrl.createFuelType);
router.put("/:id",     ctrl.updateFuelType);
router.delete("/:id",  ctrl.deleteFuelType);

module.exports = router;