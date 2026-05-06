const mongoose = require("mongoose");

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^[6-9]\d{9}$/;

const cleanText = (value) => String(value || "").trim();

const cleanPhone = (value) => cleanText(value).replace(/\D/g, "").slice(-10);

const isEmail = (value) => emailPattern.test(cleanText(value).toLowerCase());

const isPhone = (value) => phonePattern.test(cleanPhone(value));

const isObjectId = (value) => mongoose.Types.ObjectId.isValid(value);

const fail = (res, message, status = 400) =>
  res.status(status).json({ success: false, message });

module.exports = {
  cleanText,
  cleanPhone,
  fail,
  isEmail,
  isObjectId,
  isPhone,
};
