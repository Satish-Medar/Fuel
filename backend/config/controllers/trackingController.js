const { Delivery, Order, DeliveryPerson } = require("../models");
const { fail } = require("../../utils/validators");

// GET live location for a delivery
exports.getTracking = async (req, res) => {
  try {
    const delivery = await Delivery.findOne({
      order_id: req.params.order_id,
    }).populate("person_id");
    if (!delivery)
      return res
        .status(404)
        .json({ success: false, message: "No delivery found for this order" });
    res.json({ success: true, data: delivery });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH update GPS coordinates
exports.updateLocation = async (req, res) => {
  const { latitude, longitude } = req.body;
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    return fail(res, "Latitude must be between -90 and 90.");
  }
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    return fail(res, "Longitude must be between -180 and 180.");
  }

  try {
    const delivery = await Delivery.findOneAndUpdate(
      { order_id: req.params.order_id },
      { latitude: lat, longitude: lng },
      { new: true },
    );
    if (!delivery)
      return res
        .status(404)
        .json({ success: false, message: "Delivery not found" });
    res.json({ success: true, message: "Location updated" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET all deliveries with status history (admin real-time view)
exports.getAllTracking = async (req, res) => {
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
      customer_name: delivery.order_id?.customer_id?.full_name || null,
      customer_phone: delivery.order_id?.customer_id?.phone || null,
      delivery_person: delivery.person_id?.full_name || null,
      vehicle_no: delivery.person_id?.vehicle_no || null,
    }));

    res.json({ success: true, data: formatted });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
