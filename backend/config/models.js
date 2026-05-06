const mongoose = require("./db");
const bcrypt = require("bcryptjs");
const { Schema } = mongoose;

const buildOptions = (idName) => ({
  timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  toJSON: {
    virtuals: true,
    versionKey: false,
    transform(doc, ret) {
      ret.id = ret._id.toString();
      ret[idName] = ret.id;
      delete ret._id;
    },
  },
});

const CustomerSchema = new Schema(
  {
    full_name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    phone: { type: String, default: null },
    password: { type: String, required: true },
    role: { type: String, enum: ["customer", "admin"], default: "customer" },
  },
  buildOptions("customer_id"),
);

CustomerSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

CustomerSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

const FuelTypeSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 50 },
    price_per_unit: { type: Number, required: true, min: 1 },
    unit: { type: String, enum: ["litre", "kg"], default: "litre" },
    description: { type: String, default: null },
    is_active: { type: Boolean, default: true },
  },
  buildOptions("fuel_type_id"),
);

const OrderItemSchema = new Schema(
  {
    fuel_type_id: {
      type: Schema.Types.ObjectId,
      ref: "FuelType",
      required: true,
    },
    fuel_name: { type: String, required: true },
    unit: { type: String, required: true },
    quantity: { type: Number, required: true },
    unit_price: { type: Number, required: true },
    subtotal: { type: Number, required: true },
  },
  { _id: false },
);

const OrderSchema = new Schema(
  {
    customer_id: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },
    address_id: { type: String, default: null },
    delivery_address: { type: String, default: null },
    contact_phone: { type: String, default: null },
    priority: {
      type: String,
      enum: ["standard", "urgent", "scheduled"],
      default: "standard",
    },
    delivery_window: { type: String, default: null },
    items: { type: [OrderItemSchema], default: [] },
    total_amount: { type: Number, required: true, default: 0 },
    notes: { type: String, default: null },
    status: {
      type: String,
      enum: ["pending", "confirmed", "in_transit", "delivered", "cancelled"],
      default: "pending",
    },
  },
  buildOptions("order_id"),
);

const PaymentMethodSchema = new Schema(
  {
    method_name: { type: String, required: true },
    is_active: { type: Boolean, default: true },
  },
  buildOptions("method_id"),
);

const PaymentGatewaySchema = new Schema(
  {
    gateway_name: { type: String, required: true },
    is_active: { type: Boolean, default: true },
  },
  buildOptions("gateway_id"),
);

const PaymentSchema = new Schema(
  {
    order_id: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    method_id: {
      type: Schema.Types.ObjectId,
      ref: "PaymentMethod",
      default: null,
    },
    gateway_id: {
      type: Schema.Types.ObjectId,
      ref: "PaymentGateway",
      default: null,
    },
    amount: { type: Number, required: true },
    transaction_ref: { type: String, default: null },
    status: { type: String, default: "completed" },
    paid_at: { type: Date, default: Date.now },
  },
  buildOptions("payment_id"),
);

const DeliveryPersonSchema = new Schema(
  {
    full_name: { type: String, required: true },
    phone: { type: String, default: null },
    vehicle_no: { type: String, default: null },
    is_available: { type: Boolean, default: true },
  },
  buildOptions("person_id"),
);

const DeliverySchema = new Schema(
  {
    order_id: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    person_id: {
      type: Schema.Types.ObjectId,
      ref: "DeliveryPerson",
      default: null,
    },
    scheduled_at: { type: Date, default: null },
    fuel_loaded_litres: { type: Number, default: null },
    fuel_delivered_litres: { type: Number, default: null },
    fuel_loss: { type: Number, default: null },
    status: {
      type: String,
      enum: ["assigned", "en_route", "delivered", "cancelled"],
      default: "assigned",
    },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    delivered_at: { type: Date, default: null },
  },
  buildOptions("delivery_id"),
);

const DeliveryStatusHistorySchema = new Schema(
  {
    delivery_id: {
      type: Schema.Types.ObjectId,
      ref: "Delivery",
      required: true,
    },
    status: { type: String, required: true },
    note: { type: String, default: null },
    changed_at: { type: Date, default: Date.now },
  },
  buildOptions("history_id"),
);

const CancellationSchema = new Schema(
  {
    order_id: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    reason: { type: String, default: null },
    cancelled_by: { type: String, default: "customer" },
    cancelled_at: { type: Date, default: Date.now },
  },
  buildOptions("cancellation_id"),
);

module.exports = {
  Customer: mongoose.model("Customer", CustomerSchema),
  FuelType: mongoose.model("FuelType", FuelTypeSchema),
  Order: mongoose.model("Order", OrderSchema),
  PaymentMethod: mongoose.model("PaymentMethod", PaymentMethodSchema),
  PaymentGateway: mongoose.model("PaymentGateway", PaymentGatewaySchema),
  Payment: mongoose.model("Payment", PaymentSchema),
  DeliveryPerson: mongoose.model("DeliveryPerson", DeliveryPersonSchema),
  Delivery: mongoose.model("Delivery", DeliverySchema),
  DeliveryStatusHistory: mongoose.model(
    "DeliveryStatusHistory",
    DeliveryStatusHistorySchema,
  ),
  Cancellation: mongoose.model("Cancellation", CancellationSchema),
};
