const { Payment, Order, PaymentMethod, PaymentGateway } = require("../models");
const { cleanText, fail, isObjectId } = require("../../utils/validators");

// GET all payments
exports.getAllPayments = async (req, res) => {
  try {
    const payments = await Payment.find()
      .populate({
        path: "order_id",
        populate: { path: "customer_id", select: "full_name" },
      })
      .populate("method_id")
      .populate("gateway_id")
      .sort({ paid_at: -1 });

    const rows = payments.map((payment) => ({
      payment_id: payment.payment_id,
      order_id: payment.order_id?.order_id || null,
      order_total: payment.order_id?.total_amount || null,
      customer_name: payment.order_id?.customer_id?.full_name || null,
      method_name: payment.method_id?.method_name || null,
      gateway_name: payment.gateway_id?.gateway_name || null,
      amount: payment.amount,
      transaction_ref: payment.transaction_ref,
      status: payment.status,
      paid_at: payment.paid_at,
    }));

    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET payment by order ID
exports.getPaymentByOrder = async (req, res) => {
  try {
    const payment = await Payment.findOne({ order_id: req.params.order_id });
    res.json({ success: true, data: payment || null });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST create payment
exports.createPayment = async (req, res) => {
  const { order_id, method_id, gateway_id, amount, transaction_ref } = req.body;
  const paymentAmount = Number(amount);

  if (!order_id || !isObjectId(order_id)) {
    return fail(res, "A valid order is required to record payment.");
  }
  if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
    return fail(res, "Payment amount must be a positive number.");
  }
  if (method_id && !isObjectId(method_id)) return fail(res, "Invalid payment method.");
  if (gateway_id && !isObjectId(gateway_id)) return fail(res, "Invalid payment gateway.");

  try {
    const order = await Order.findById(order_id);
    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    if (order.status === "cancelled") return fail(res, "Cancelled orders cannot be paid.");

    if (method_id) {
      const method = await PaymentMethod.findOne({ _id: method_id, is_active: true });
      if (!method) return fail(res, "Selected payment method is unavailable.");
    }
    if (gateway_id) {
      const gateway = await PaymentGateway.findOne({ _id: gateway_id, is_active: true });
      if (!gateway) return fail(res, "Selected payment gateway is unavailable.");
    }

    const paid = await Payment.aggregate([
      { $match: { order_id: order._id, status: "completed" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);
    const paidTotal = paid[0]?.total || 0;
    const due = Math.max(order.total_amount - paidTotal, 0);
    if (due <= 0) return fail(res, "This order is already fully paid.", 409);
    if (paymentAmount > due + 0.01) {
      return fail(res, `Payment exceeds the remaining due amount of ${due.toFixed(2)}.`);
    }

    const payment = await Payment.create({
      order_id,
      method_id: method_id || null,
      gateway_id: gateway_id || null,
      amount: paymentAmount,
      transaction_ref: cleanText(transaction_ref) || null,
      status: "completed",
      paid_at: new Date(),
    });

    if (order.status === "pending") {
      await Order.findByIdAndUpdate(order_id, { status: "confirmed" });
    }

    res.status(201).json({
      success: true,
      payment_id: payment._id.toString(),
      remaining_amount: Math.max(due - paymentAmount, 0),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET payment methods list
exports.getPaymentMethods = async (req, res) => {
  try {
    const rows = await PaymentMethod.find();
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
