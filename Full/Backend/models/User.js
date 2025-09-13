const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

// New schema for customer-specific details
const customerDetailsSchema = new mongoose.Schema({
  name: String,
  address: String,
  phoneNumber: String,
  photoUrl: String, // Storing URL for a photo
  vehicleNumber: String,
  vehicleName: String,
  color: String,
  purchaseDate: Date,
  insuranceDate: Date,
  expiryDate: Date,
}, { _id: false }); // Do not create an _id for this subdocument

const technicianDetailsSchema = new mongoose.Schema({
  name: String,
  age: Number,
  qualification: String,
  salary: Number,
  position: String,
  workingShift: String,
  allowance: Number
}, { _id: false });

const userSchema = new mongoose.Schema({
  username: { type: String, unique: true, required: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['admin', 'customer', 'technician'], required: true },
  technicianDetails: technicianDetailsSchema, // For technicians
  customerDetails: customerDetailsSchema,   // NEW: For customers
});

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);