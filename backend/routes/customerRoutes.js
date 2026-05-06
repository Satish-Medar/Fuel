const express = require("express");
const router = express.Router();
const ctrl = require("../config/controllers/customerController");
const { authenticateToken } = require("../middlewares/authMiddleware");

router.get("/", authenticateToken, ctrl.getAllCustomers);
router.get("/me", authenticateToken, ctrl.getCurrentCustomer);
router.get("/:id", authenticateToken, ctrl.getCustomerById);
router.post("/", authenticateToken, ctrl.createCustomer);
router.put("/:id", authenticateToken, ctrl.updateCustomer);
router.delete("/:id", authenticateToken, ctrl.deleteCustomer);
router.post("/auth/register", ctrl.registerCustomer);
router.post("/auth/login", ctrl.loginCustomer);

module.exports = router;
