const { Cancellation, Order } = require("../models");

// POST cancel an order
exports.cancelOrder = async (req, res) => {
  const { order_id, reason, cancelled_by } = req.body;
  if (!order_id)
    return res
      .status(400)
      .json({ success: false, message: "order_id is required" });

  try {
    const order = await Order.findById(order_id);
    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });

    if (["delivered", "cancelled"].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel an order with status: ${order.status}`,
      });
    }

    order.status = "cancelled";
    await order.save();

    await Cancellation.create({
      order_id,
      reason: reason || null,
      cancelled_by: cancelled_by || "customer",
      cancelled_at: new Date(),
    });

    res.json({ success: true, message: "Order cancelled successfully" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET all cancellations
exports.getAllCancellations = async (req, res) => {
  try {
    const rows = await Cancellation.find()
      .populate({
        path: "order_id",
        populate: { path: "customer_id", select: "full_name" },
      })
      .sort({ cancelled_at: -1 });

    const formatted = rows.map((item) => ({
      cancellation_id: item.cancellation_id,
      order_id: item.order_id?.order_id || null,
      total_amount: item.order_id?.total_amount || null,
      customer_name: item.order_id?.customer_id?.full_name || null,
      reason: item.reason,
      cancelled_by: item.cancelled_by,
      cancelled_at: item.cancelled_at,
    }));

    res.json({ success: true, data: formatted });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
