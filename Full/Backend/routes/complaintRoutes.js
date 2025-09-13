// routes/complaintRoutes.js
const express = require('express');
const router = express.Router();
const complaintController = require('../controllers/complaintController');
const authMiddleware = require('../middleware/authMiddleware');

// --- Customer Complaint Routes ---
// POST /complaints: Create a new complaint
router.post('/', authMiddleware(['customer']), complaintController.createComplaint);
// GET /complaints: Get all complaints for the logged-in customer
router.get('/', authMiddleware(['customer']), complaintController.getComplaintsByCustomer);
// PUT /complaints/:complaintId: Update a specific complaint (only if pending)
router.put('/:complaintId', authMiddleware(['customer']), complaintController.updateComplaintByCustomer);
// DELETE /complaints/:complaintId: Delete a specific complaint (only if pending)
router.delete('/:complaintId', authMiddleware(['customer']), complaintController.deleteComplaintByCustomer);


// --- Admin Complaint Routes ---
// GET /complaints/admin: Get all complaints for admin
router.get('/admin', authMiddleware(['admin']), complaintController.getAllComplaints);
// PUT /complaints/admin/:complaintId/assign: Assign a technician to a complaint
router.put('/admin/:complaintId/assign', authMiddleware(['admin']), complaintController.assignTechnician);
// PUT /complaints/admin/:complaintId/status: Admin can manually update status (e.g., reject, re-pending)
router.put('/admin/:complaintId/status', authMiddleware(['admin']), complaintController.updateComplaintStatusByAdmin);


// --- Technician Complaint Routes ---
// GET /complaints/technician: Get complaints assigned to the logged-in technician
router.get('/technician', authMiddleware(['technician']), complaintController.getComplaintsAssignedToMe);
// PUT /complaints/technician/:complaintId/status: Update status (In Progress, Completed, Rejected)
router.put('/technician/:complaintId/status', authMiddleware(['technician']), complaintController.updateComplaintStatusByTechnician);
// PUT /complaints/technician/:complaintId/notes: Add/update technician notes
router.put('/technician/:complaintId/notes', authMiddleware(['technician']), complaintController.addTechnicianNotes);

module.exports = router;