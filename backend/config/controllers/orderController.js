const { Order, FuelType, Customer, Delivery } = require("../models");
const {
  cleanPhone,
  cleanText,
  fail,
  isObjectId,
  isPhone,
} = require("../../utils/validators");

const allowedOrderStatuses = [
  "pending",
  "confirmed",
  "in_transit",
  "delivered",
  "cancelled",
];
const allowedPriorities = ["standard", "urgent", "scheduled"];

// GET all orders (with customer info)
exports.getAllOrders = async (req, res) => {
  try {
    const rows = await Order.find()
      .populate({ path: "customer_id", select: "full_name email" })
      .sort({ created_at: -1 });
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET orders for a specific customer
exports.getOrdersByCustomer = async (req, res) => {
  try {
    const rows = await Order.find({ customer_id: req.params.customer_id }).sort(
      { created_at: -1 },
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET single order with items
exports.getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate({
      path: "customer_id",
      select: "full_name email",
    });
    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    res.json({ success: true, data: order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST create order
exports.createOrder = async (req, res) => {
  const {
    customer_id: requestedCustomerId,
    address_id,
    delivery_address: rawDeliveryAddress,
    contact_phone: rawContactPhone,
    priority: rawPriority,
    delivery_window: rawDeliveryWindow,
    items,
    notes,
  } = req.body;
  const customer_id = requestedCustomerId || req.customer?._id;

  if (!customer_id || !isObjectId(customer_id)) {
    return fail(res, "A valid customer is required for the order.");
  }
  if (!Array.isArray(items) || !items.length) {
    return fail(res, "Add at least one fuel item to place an order.");
  }

  const delivery_address = cleanText(rawDeliveryAddress);
  const contact_phone = rawContactPhone ? cleanPhone(rawContactPhone) : null;
  const priority = cleanText(rawPriority || "standard").toLowerCase();
  const delivery_window = cleanText(rawDeliveryWindow);

  if (delivery_address.length < 10) {
    return fail(res, "Delivery address must be at least 10 characters.");
  }
  if (!contact_phone || !isPhone(contact_phone)) {
    return fail(res, "A valid 10 digit contact number is required.");
  }
  if (!allowedPriorities.includes(priority)) {
    return fail(res, "Priority must be standard, urgent, or scheduled.");
  }
  if (priority === "scheduled" && delivery_window.length < 3) {
    return fail(res, "Delivery window is required for scheduled orders.");
  }

  try {
    const customer = await Customer.findById(customer_id);
    if (!customer)
      return res
        .status(404)
        .json({ success: false, message: "Customer not found" });

    const fuelTypeIds = items.map((item) => item.fuel_type_id);
    if (fuelTypeIds.some((id) => !isObjectId(id))) {
      return fail(res, "Every fuel item must have a valid fuel type.");
    }
    if (new Set(fuelTypeIds).size !== fuelTypeIds.length) {
      return fail(res, "Combine duplicate fuel items into a single line.");
    }

    const fuelTypes = await FuelType.find({ _id: { $in: fuelTypeIds } });
    const fuelMap = new Map(fuelTypes.map((ft) => [ft._id.toString(), ft]));

    let total = 0;
    const enrichedItems = [];

    for (const item of items) {
      const ft = fuelMap.get(item.fuel_type_id);
      if (!ft) throw new Error(`Fuel type ${item.fuel_type_id} not found`);
      if (!ft.is_active) throw new Error(`${ft.name} is currently unavailable`);
      const quantity = Number(item.quantity) || 0;
      if (!Number.isFinite(quantity) || quantity < 1 || quantity > 5000) {
        return fail(res, "Fuel quantity must be between 1 and 5000 units.");
      }
      const subtotal = ft.price_per_unit * quantity;
      total += subtotal;
      enrichedItems.push({
        fuel_type_id: ft._id,
        fuel_name: ft.name,
        unit: ft.unit,
        quantity,
        unit_price: ft.price_per_unit,
        subtotal,
      });
    }

    const order = await Order.create({
      customer_id,
      address_id: address_id || null,
      delivery_address,
      contact_phone,
      priority,
      delivery_window: delivery_window || null,
      items: enrichedItems,
      total_amount: total,
      notes: cleanText(notes) || null,
    });

    res
      .status(201)
      .json({ success: true, order_id: order._id.toString(), total_amount: total });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH update order status
exports.updateOrderStatus = async (req, res) => {
  const status = cleanText(req.body.status).toLowerCase();
  if (!allowedOrderStatuses.includes(status)) {
    return fail(res, "Invalid order status.");
  }

  try {
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true },
    );
    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    res.json({ success: true, message: "Order status updated" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET dashboard summary stats
exports.getSummaryStats = async (req, res) => {
  try {
    const total_orders = await Order.countDocuments();
    const total_revenue_agg = await Order.aggregate([
      { $match: { status: { $ne: "cancelled" } } },
      { $group: { _id: null, total: { $sum: "$total_amount" } } },
    ]);
    const total_revenue = total_revenue_agg[0]?.total || 0;
    const pending_orders = await Order.countDocuments({ status: "pending" });
    const urgent_orders = await Order.countDocuments({
      priority: "urgent",
      status: { $nin: ["delivered", "cancelled"] },
    });
    const active_deliveries = await Delivery.countDocuments({
      status: { $in: ["assigned", "en_route"] },
    });
    const delivered_orders = await Order.countDocuments({
      status: "delivered",
    });
    const total_customers = await Customer.countDocuments();

    res.json({
      success: true,
      data: {
        total_orders,
        total_revenue,
        pending_orders,
        urgent_orders,
        active_deliveries,
        delivered_orders,
        total_customers,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
