const { Customer } = require("../models");
const jwt = require("jsonwebtoken");
const {
  cleanPhone,
  cleanText,
  fail,
  isEmail,
  isPhone,
} = require("../../utils/validators");

const buildCustomerPayload = (body) => {
  const full_name = cleanText(body.full_name);
  const email = cleanText(body.email).toLowerCase();
  const phone = body.phone ? cleanPhone(body.phone) : null;
  const password = cleanText(body.password);

  if (full_name.length < 2) return { error: "Full name must be at least 2 characters." };
  if (!isEmail(email)) return { error: "Enter a valid email address." };
  if (phone && !isPhone(phone)) return { error: "Enter a valid 10 digit Indian mobile number." };
  if (password.length < 6) return { error: "Password must be at least 6 characters." };

  return { full_name, email, phone, password };
};

// GET all customers
exports.getAllCustomers = async (req, res) => {
  try {
    const rows = await Customer.find(
      {},
      "full_name email phone created_at",
    ).sort({ created_at: -1 });
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET single customer by ID
exports.getCustomerById = async (req, res) => {
  try {
    const customer = await Customer.findById(
      req.params.id,
      "full_name email phone created_at",
    );
    if (!customer)
      return res
        .status(404)
        .json({ success: false, message: "Customer not found" });
    res.json({ success: true, data: customer });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST create customer
exports.createCustomer = async (req, res) => {
  const payload = buildCustomerPayload(req.body);
  if (payload.error) return fail(res, payload.error);

  try {
    const exists = await Customer.findOne({ email: payload.email });
    if (exists) return fail(res, "A customer with this email already exists.", 409);

    const customer = await Customer.create(payload);
    res.status(201).json({
      success: true,
      customer_id: customer._id.toString(),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT update customer
exports.updateCustomer = async (req, res) => {
  const full_name = cleanText(req.body.full_name);
  const phone = req.body.phone ? cleanPhone(req.body.phone) : null;
  if (full_name && full_name.length < 2) return fail(res, "Full name must be at least 2 characters.");
  if (phone && !isPhone(phone)) return fail(res, "Enter a valid 10 digit Indian mobile number.");

  try {
    const customer = await Customer.findByIdAndUpdate(
      req.params.id,
      { full_name, phone },
      { new: true },
    );
    if (!customer)
      return res
        .status(404)
        .json({ success: false, message: "Customer not found" });
    res.json({ success: true, message: "Customer updated" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE customer
exports.deleteCustomer = async (req, res) => {
  try {
    const customer = await Customer.findByIdAndDelete(req.params.id);
    if (!customer)
      return res
        .status(404)
        .json({ success: false, message: "Customer not found" });
    res.json({ success: true, message: "Customer deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST register customer
exports.registerCustomer = async (req, res) => {
  const payload = buildCustomerPayload(req.body);
  if (payload.error) return fail(res, payload.error);

  try {
    const existingCustomer = await Customer.findOne({ email: payload.email });
    if (existingCustomer) {
      return fail(res, "A customer with this email already exists.", 409);
    }

    const customer = await Customer.create(payload);

    const token = jwt.sign(
      { id: customer._id },
      process.env.JWT_SECRET || "your-secret-key",
      { expiresIn: "1h" },
    );

    res.status(201).json({
      success: true,
      message: "Customer registered successfully",
      token,
      customer: {
        id: customer._id.toString(),
        customer_id: customer._id.toString(),
        full_name: customer.full_name,
        email: customer.email,
        role: customer.role,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET currently authenticated customer
exports.getCurrentCustomer = async (req, res) => {
  if (!req.customer) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  res.json({
    success: true,
    data: {
      id: req.customer._id.toString(),
      customer_id: req.customer._id.toString(),
      full_name: req.customer.full_name,
      email: req.customer.email,
      phone: req.customer.phone,
      role: req.customer.role,
    },
  });
};

// POST login customer
exports.loginCustomer = async (req, res) => {
  const email = cleanText(req.body.email).toLowerCase();
  const password = cleanText(req.body.password);
  if (!isEmail(email) || !password) {
    return fail(res, "Enter a valid email and password.");
  }

  try {
    const customer = await Customer.findOne({ email });
    if (!customer || !(await customer.comparePassword(password))) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials" });
    }

    const token = jwt.sign(
      { id: customer._id },
      process.env.JWT_SECRET || "your-secret-key",
      { expiresIn: "1h" },
    );

    res.json({
      success: true,
      message: "Login successful",
      token,
      customer: {
        id: customer._id.toString(),
        customer_id: customer._id.toString(),
        full_name: customer.full_name,
        email: customer.email,
        role: customer.role,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
