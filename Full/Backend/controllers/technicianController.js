const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/config');

function generateToken(user) {
  return jwt.sign({ id: user._id, role: user.role, username: user.username }, JWT_SECRET, { expiresIn: '1d' });
}

exports.technicianLogin = async (req, res) => {
  const { username, password } = req.body;

  try {
    const technician = await User.findOne({ username, role: 'technician' });
    if (!technician) return res.status(401).json({ message: 'Invalid credentials' });

    const isMatch = await technician.comparePassword(password);
    if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });

    const token = generateToken(technician);
    res.json({ token, user: { username: technician.username, role: technician.role } });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getDashboard = async (req, res) => {
  try {
    const technician = await User.findById(req.user.id).select('-password');
    if (!technician || technician.role !== 'technician') {
      return res.status(403).json({ message: 'Access denied' });
    }
    res.json({ technicianDetails: technician.technicianDetails, username: technician.username });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
// Update technician details