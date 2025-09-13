const User = require('../models/User');
const Complaint = require('../models/Complaint'); // <-- ADD THIS LINE
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/config');
const auth = require('../middleware/authMiddleware'); // Assuming you have an authentication middleware

function generateToken(user) {
  return jwt.sign({ id: user._id, role: user.role, username: user.username }, JWT_SECRET, { expiresIn: '1d' });
}

// Admin login
exports.adminLogin = async (req, res) => {
  const { username, password } = req.body;
  try {
    const admin = await User.findOne({ username, role: 'admin' });
    if (!admin) return res.status(401).json({ message: 'Invalid admin credentials' });

    const isMatch = await admin.comparePassword(password);
    if (!isMatch) return res.status(401).json({ message: 'Invalid admin credentials' });

    const token = generateToken(admin);
    res.json({ token, user: { username: admin.username, role: admin.role } });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Create technician
exports.createTechnician = async (req, res) => {
  const {
    username,
    password,
    name,
    age,
    qualification,
    salary,
    position,
    workingShift,
    allowance
  } = req.body;

  try {
    const existing = await User.findOne({ username });
    if (existing) return res.status(400).json({ message: 'Username already exists' });

    const technician = new User({
      username,
      password,
      role: 'technician',
      technicianDetails: { name, age, qualification, salary, position, workingShift, allowance }
    });

    await technician.save();
    res.status(201).json({ message: 'Technician created', technician });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Get all technicians
exports.getTechnicians = async (req, res) => {
  try {
    const technicians = await User.find({ role: 'technician' }).select('-password');
    res.json(technicians);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Get technician by ID
exports.getTechnicianById = async (req, res) => {
  try {
    const technician = await User.findById(req.params.id).select('-password');
    if (!technician || technician.role !== 'technician') {
      return res.status(404).json({ message: 'Technician not found' });
    }
    res.json(technician);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Update technician by ID
exports.updateTechnician = async (req, res) => {
  const {
    username,
    password,
    name,
    age,
    qualification,
    salary,
    position,
    workingShift,
    allowance
  } = req.body;

  try {
    const technician = await User.findById(req.params.id);
    if (!technician || technician.role !== 'technician') {
      return res.status(404).json({ message: 'Technician not found' });
    }

    // Update fields only if provided
    if (username) technician.username = username;
    // Password will be re-hashed by the pre('save') hook if modified
    if (password) technician.password = password; 
    
    // Update technicianDetails fields
    if (technician.technicianDetails) { // Ensure technicianDetails object exists before updating
      if (name !== undefined) technician.technicianDetails.name = name;
      if (age !== undefined) technician.technicianDetails.age = age;
      if (qualification !== undefined) technician.technicianDetails.qualification = qualification;
      if (salary !== undefined) technician.technicianDetails.salary = salary;
      if (position !== undefined) technician.technicianDetails.position = position;
      if (workingShift !== undefined) technician.technicianDetails.workingShift = workingShift;
      if (allowance !== undefined) technician.technicianDetails.allowance = allowance;
    } else {
      // If technicianDetails somehow doesn't exist, create it (though it should from createTechnician)
      technician.technicianDetails = { name, age, qualification, salary, position, workingShift, allowance };
    }

    await technician.save(); // This will trigger the pre-save hook for password hashing if 'password' was changed
    res.json({ message: 'Technician updated', technician });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// Delete technician by ID
exports.deleteTechnician = async (req, res) => {
  try {
    // Use findByIdAndDelete directly on the User model
    const deletedTechnician = await User.findByIdAndDelete(req.params.id);

    // Add an extra check to ensure it was a technician and found/deleted
    if (!deletedTechnician || deletedTechnician.role !== 'technician') {
      return res.status(404).json({ message: 'Technician not found or could not be deleted' });
    }

    res.json({ message: 'Technician deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};


// --- NEW: Get Admin Dashboard Summary Stats ---
exports.getAdminDashboardStats = async (req, res) => {
  try {
    const totalTechnicians = await User.countDocuments({ role: 'technician' });
    const totalCustomers = await User.countDocuments({ role: 'customer' });
    const totalComplaints = await Complaint.countDocuments();
    // For admin, 'Rejected' complaints might still be considered 'open' in terms of requiring admin attention
    const openComplaints = await Complaint.countDocuments({ status: { $in: ['Pending', 'Assigned', 'In Progress', 'Rejected'] } }); 

    // Complaints by Status (for Pie Chart/List)
    const complaintsByStatus = await Complaint.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { _id: 0, status: '$_id', count: 1 } }
    ]);
    const statusMap = {};
    // Initialize all possible statuses to 0 to ensure consistent data
    const allStatuses = ['Pending', 'Assigned', 'In Progress', 'Resolved', 'Closed', 'Rejected'];
    allStatuses.forEach(status => statusMap[status] = 0);
    complaintsByStatus.forEach(item => { statusMap[item.status] = item.count; });

    // Complaints by Day (for Bar Chart/List - last 7 days example)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0); // Start of day 7 days ago

    const complaintsByDay = await Complaint.aggregate([
        { $match: { createdAt: { $gte: sevenDaysAgo } } },
        {
            $group: {
                _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
                count: { $sum: 1 }
            }
        },
        { $sort: { _id: 1 } }
    ]);
    
    // Fill in missing days with 0 count for the chart/list
    const fullDateRange = [];
    for(let i = 0; i < 7; i++){
        const d = new Date();
        d.setDate(d.getDate() - (6 - i)); // Get dates for the last 7 days, ending today
        fullDateRange.push(d.toISOString().split('T')[0]);
    }
    const complaintsByDayFormatted = fullDateRange.map(date => {
        const found = complaintsByDay.find(item => item._id === date);
        return { date, count: found ? found.count : 0 };
    });


    res.json({
      totalTechnicians,
      totalCustomers,
      totalComplaints,
      openComplaints,
      complaintsByStatus: statusMap,
      complaintsByDay: complaintsByDayFormatted,
    });

  } catch (error) {
    console.error("Error fetching admin dashboard stats:", error);
    res.status(500).json({ message: 'Server error fetching admin dashboard stats' });
  }
};