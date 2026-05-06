const jwt = require("jsonwebtoken");
const Customer = require("../config/models").Customer;

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ message: "Access token required" });
  }

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "your-secret-key",
    );
    const customer = await Customer.findById(decoded.id);
    if (!customer) {
      return res.status(401).json({ message: "Invalid token" });
    }
    req.customer = customer;
    next();
  } catch (error) {
    res.status(403).json({ message: "Invalid token" });
  }
};

const requireRole = (role) => {
  return (req, res, next) => {
    if (!req.customer || req.customer.role !== role) {
      return res.status(403).json({ message: "Insufficient permissions" });
    }
    next();
  };
};

module.exports = { authenticateToken, requireRole };
