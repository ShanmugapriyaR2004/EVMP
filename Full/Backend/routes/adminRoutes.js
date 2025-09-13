const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admincontroller');
const authMiddleware = require('../middleware/authMiddleware'); // Assuming this handles both protect and authorizeRoles

router.post('/login', adminController.adminLogin);

// Protect CRUD routes with admin role only
router.post('/technicians', authMiddleware(['admin']), adminController.createTechnician);
router.get('/technicians', authMiddleware(['admin']), adminController.getTechnicians);
router.get('/technicians/:id', authMiddleware(['admin']), adminController.getTechnicianById);
router.put('/technicians/:id', authMiddleware(['admin']), adminController.updateTechnician);
router.delete('/technicians/:id', authMiddleware(['admin']), adminController.deleteTechnician);

// --- NEW: Admin Dashboard Stats Route ---
router.get('/dashboard-stats', authMiddleware(['admin']), adminController.getAdminDashboardStats);

module.exports = router;