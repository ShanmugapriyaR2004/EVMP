// controllers/customerController.js
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/config');

function generateToken(user) {
  return jwt.sign({ id: user._id, role: user.role, username: user.username }, JWT_SECRET, { expiresIn: '1d' });
}

exports.customerRegister = async (req, res) => {
  const { username, password } = req.body;

  try {
    const existingUser = await User.findOne({ username });
    if (existingUser) return res.status(400).json({ message: 'Username already taken' });

    const customer = new User({ username, password, role: 'customer' });
    await customer.save();

    const token = generateToken(customer);
    res.json({ token, user: { username: customer.username, role: customer.role } });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

exports.customerLogin = async (req, res) => {
  const { username, password } = req.body;

  try {
    const customer = await User.findOne({ username, role: 'customer' });
    if (!customer) return res.status(401).json({ message: 'Invalid credentials' });

    const isMatch = await customer.comparePassword(password);
    if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });

    const token = generateToken(customer);
    res.json({ token, user: { username: customer.username, role: customer.role } });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

