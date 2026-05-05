const express    = require("express");
const cors       = require("cors");
const bodyParser = require("body-parser");
const path       = require("path");
require("dotenv").config();

const app = express();

// ── Middleware ────────────────────────────────────────────────
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// ── Static files ──────────────────────────────────────────────
app.use(express.static(path.join(__dirname, "public")));

// ── API Routes ────────────────────────────────────────────────
app.use("/api/customers",     require("./routes/customerRoutes"));
app.use("/api/orders",        require("./routes/orderRoutes"));
app.use("/api/payments",      require("./routes/paymentRoutes"));
app.use("/api/delivery",      require("./routes/deliveryRoutes"));
app.use("/api/fuel",          require("./routes/fuelRoutes"));
app.use("/api/tracking",      require("./routes/trackingRoutes"));
app.use("/api/cancellations", require("./routes/cancellationRoutes"));

// ── Serve frontend for all other routes ──────────────────────
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ── Global error handler ──────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: "Internal server error" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\n🚀  FuelDrop server running → http://localhost:${PORT}`);
  console.log(`📡  API base: http://localhost:${PORT}/api`);
});