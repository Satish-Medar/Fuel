const express = require("express");
const router = express.Router();
const ctrl = require("../config/controllers/fuelController");
const { authenticateToken } = require("../middlewares/authMiddleware");

router.get("/", ctrl.getAllFuelTypes);
router.get("/:id", ctrl.getFuelTypeById);
router.post("/", authenticateToken, ctrl.createFuelType);
router.put("/:id", authenticateToken, ctrl.updateFuelType);
router.delete("/:id", authenticateToken, ctrl.deleteFuelType);

module.exports = router;
