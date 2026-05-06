const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const path = require("path");
require("dotenv").config();
require("./config/db");

const {
  FuelType,
  PaymentMethod,
  PaymentGateway,
  DeliveryPerson,
} = require("./config/models");

const app = express();

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

const reactBuildPath = path.join(__dirname, "..", "frontend", "dist");
const fallbackPublicPath = path.join(__dirname, "public");

app.use(express.static(reactBuildPath));
app.use(express.static(fallbackPublicPath));

app.use("/api/customers", require("./routes/customerRoutes"));
app.use("/api/orders", require("./routes/orderRoutes"));
app.use("/api/payments", require("./routes/paymentRoutes"));
app.use("/api/delivery", require("./routes/deliveryRoutes"));
app.use("/api/fuel", require("./routes/fuelRoutes"));
app.use("/api/tracking", require("./routes/trackingRoutes"));
app.use("/api/cancellations", require("./routes/cancellationRoutes"));

app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "FuelDrop API is healthy" });
});

app.get("*", (req, res) => {
  const reactIndex = path.join(reactBuildPath, "index.html");
  res.sendFile(reactIndex, (err) => {
    if (err) res.sendFile(path.join(fallbackPublicPath, "index.html"));
  });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: "Internal server error" });
});

const seedDefaults = async () => {
  await Promise.all([
    FuelType.countDocuments().then((count) => {
      if (count) return null;
      return FuelType.insertMany([
        {
          name: "Petrol",
          price_per_unit: 104.25,
          unit: "litre",
          description: "Regular unleaded petrol for cars and bikes",
        },
        {
          name: "Diesel",
          price_per_unit: 92.8,
          unit: "litre",
          description: "Commercial and passenger diesel supply",
        },
        {
          name: "Premium Petrol",
          price_per_unit: 112.4,
          unit: "litre",
          description: "Higher octane petrol for performance engines",
        },
      ]);
    }),
    PaymentMethod.countDocuments().then((count) => {
      if (count) return null;
      return PaymentMethod.insertMany([
        { method_name: "UPI" },
        { method_name: "Card" },
        { method_name: "Cash on Delivery" },
      ]);
    }),
    PaymentGateway.countDocuments().then((count) => {
      if (count) return null;
      return PaymentGateway.create({ gateway_name: "Manual" });
    }),
    DeliveryPerson.countDocuments().then((count) => {
      if (count) return null;
      return DeliveryPerson.insertMany([
        {
          full_name: "Arjun Mehta",
          phone: "9876500101",
          vehicle_no: "MH 12 FD 2041",
        },
        {
          full_name: "Nisha Rao",
          phone: "9876500102",
          vehicle_no: "MH 12 FD 2042",
        },
      ]);
    }),
  ]);
};

const DEFAULT_PORT = parseInt(process.env.PORT, 10) || 5000;
const fallbackPorts = [5001, 5002, 5003, 5004, 5005];
const candidatePorts = process.env.PORT
  ? [DEFAULT_PORT]
  : [DEFAULT_PORT, ...fallbackPorts];

const startServer = (ports) => {
  const port = ports[0];
  const server = app.listen(port, () => {
    seedDefaults().catch((err) => {
      console.warn("Default data seed skipped:", err.message);
    });
    console.log(`\nFuelDrop server running: http://localhost:${port}`);
    console.log(`API base: http://localhost:${port}/api`);
  });

  server.on("error", (err) => {
    if (err.code === "EADDRINUSE" && ports.length > 1 && !process.env.PORT) {
      console.warn(`Port ${port} is busy. Trying port ${ports[1]}...`);
      startServer(ports.slice(1));
    } else {
      console.error(err);
      process.exit(1);
    }
  });
};

startServer(candidatePorts);
