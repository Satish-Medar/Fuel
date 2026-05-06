const {
  Delivery,
  Order,
  DeliveryPerson,
  DeliveryStatusHistory,
} = require("../models");
const { cleanText, fail, isObjectId } = require("../../utils/validators");

const transitions = {
  assigned: ["en_route", "cancelled"],
  en_route: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};

// GET all deliveries
exports.getAllDeliveries = async (req, res) => {
  try {
    const rows = await Delivery.find()
      .populate({
        path: "order_id",
        populate: { path: "customer_id", select: "full_name phone" },
      })
      .populate("person_id")
      .sort({ created_at: -1 });

    const formatted = rows.map((delivery) => ({
      ...delivery.toJSON(),
      order_status: delivery.order_id?.status || null,
      customer_name: delivery.order_id?.customer_id?.full_name || null,
      customer_phone: delivery.order_id?.customer_id?.phone || null,
      delivery_person: delivery.person_id?.full_name || null,
      dp_phone: delivery.person_id?.phone || null,
      vehicle_no: delivery.person_id?.vehicle_no || null,
    }));

    res.json({ success: true, data: formatted });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET delivery by order ID
exports.getDeliveryByOrder = async (req, res) => {
  try {
    const delivery = await Delivery.findOne({
      order_id: req.params.order_id,
    }).populate("person_id");
    res.json({ success: true, data: delivery || null });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST assign delivery
exports.assignDelivery = async (req, res) => {
  const { order_id, person_id, scheduled_at, fuel_loaded_litres } = req.body;
  if (!order_id || !isObjectId(order_id)) {
    return fail(res, "A valid order is required for delivery assignment.");
  }
  if (person_id && !isObjectId(person_id)) return fail(res, "Invalid delivery person.");

  const loaded = fuel_loaded_litres === "" ? null : Number(fuel_loaded_litres);
  if (loaded !== null && (!Number.isFinite(loaded) || loaded <= 0)) {
    return fail(res, "Fuel loaded must be a positive number.");
  }

  try {
    const order = await Order.findById(order_id);
    if (!order) return fail(res, "Order not found.", 404);
    if (["delivered", "cancelled"].includes(order.status)) {
      return fail(res, "Closed orders cannot be assigned for delivery.");
    }

    const duplicate = await Delivery.findOne({
      order_id,
      status: { $in: ["assigned", "en_route"] },
    });
    if (duplicate) return fail(res, "This order already has an active delivery.", 409);

    if (person_id) {
      const person = await DeliveryPerson.findById(person_id);
      if (!person) return fail(res, "Delivery person not found.", 404);
      if (!person.is_available) return fail(res, "Selected delivery person is already assigned.");
    }

    const delivery = await Delivery.create({
      order_id,
      person_id: person_id || null,
      scheduled_at: scheduled_at || null,
      fuel_loaded_litres: loaded,
      status: "assigned",
    });

    await Order.findByIdAndUpdate(order_id, { status: "confirmed" });
    if (person_id) await DeliveryPerson.findByIdAndUpdate(person_id, { is_available: false });
    await DeliveryStatusHistory.create({
      delivery_id: delivery._id,
      status: "assigned",
      note: "Delivery assigned",
    });

    res
      .status(201)
      .json({ success: true, delivery_id: delivery._id.toString() });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH update delivery status
exports.updateDeliveryStatus = async (req, res) => {
  const { fuel_delivered_litres, latitude, longitude, note } = req.body;
  const status = cleanText(req.body.status).toLowerCase();
  const { id } = req.params;

  try {
    const delivery = await Delivery.findById(id);
    if (!delivery)
      return res
        .status(404)
        .json({ success: false, message: "Delivery not found" });
    if (!transitions[delivery.status]?.includes(status)) {
      return fail(
        res,
        `Cannot move delivery from ${delivery.status} to ${status}.`,
      );
    }

    delivery.status = status;
    if (status === "en_route") {
      await Order.findByIdAndUpdate(delivery.order_id, {
        status: "in_transit",
      });
    }
    if (status === "delivered") {
      delivery.delivered_at = new Date();
      const delivered = Number(fuel_delivered_litres);
      if (!Number.isFinite(delivered) || delivered <= 0) {
        return fail(res, "Delivered fuel quantity is required.");
      }
      if (delivery.fuel_loaded_litres && delivered > delivery.fuel_loaded_litres) {
        return fail(res, "Delivered fuel cannot exceed loaded fuel.");
      }
      delivery.fuel_delivered_litres = delivered;
      if (delivery.fuel_loaded_litres) {
        delivery.fuel_loss = Number((delivery.fuel_loaded_litres - delivered).toFixed(2));
      }
      await Order.findByIdAndUpdate(delivery.order_id, { status: "delivered" });
      if (delivery.person_id) {
        await DeliveryPerson.findByIdAndUpdate(delivery.person_id, {
          is_available: true,
        });
      }
    }
    if (status === "cancelled") {
      await Order.findByIdAndUpdate(delivery.order_id, { status: "cancelled" });
      if (delivery.person_id) {
        await DeliveryPerson.findByIdAndUpdate(delivery.person_id, {
          is_available: true,
        });
      }
    }
    if (latitude !== undefined) delivery.latitude = latitude;
    if (longitude !== undefined) delivery.longitude = longitude;

    await delivery.save();
    await DeliveryStatusHistory.create({
      delivery_id: delivery._id,
      status,
      note: note || null,
    });

    res.json({ success: true, message: "Delivery status updated" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET delivery persons
exports.getDeliveryPersons = async (req, res) => {
  try {
    const rows = await DeliveryPerson.find().sort({ is_available: -1 });
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET status history for a delivery
exports.getStatusHistory = async (req, res) => {
  try {
    const rows = await DeliveryStatusHistory.find({
      delivery_id: req.params.id,
    }).sort({ changed_at: 1 });
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
