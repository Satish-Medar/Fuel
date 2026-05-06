const mongoose = require("mongoose");
require("dotenv").config();

const uri =
  process.env.MONGODB_URI || "mongodb://localhost:27017/fuel_delivery";

mongoose.set("strictQuery", false);

mongoose.connect(uri).catch((err) => {
  console.error("MongoDB connection failed:", err.message);
});

const db = mongoose.connection;

db.on("error", (err) => {
  console.error("MongoDB connection error:", err.message);
});

db.once("open", () => {
  console.log(`Connected to MongoDB database: ${uri}`);
});

module.exports = mongoose;
