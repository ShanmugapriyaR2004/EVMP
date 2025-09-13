// controllers/complaintController.js
const Complaint = require('../models/Complaint');
const User = require('../models/User'); // To populate user details

// --- Customer Functions ---
exports.createComplaint = async (req, res) => {
    const { vehicleNumber, complaintType, description } = req.body;
    try {
        const customer = await User.findById(req.user.id);
        if (!customer || customer.role !== 'customer') {
            return res.status(403).json({ message: 'Access denied: Not a customer' });
        }

        const complaint = new Complaint({
            customer: req.user.id,
            vehicleNumber,
            complaintType,
            description,
            status: 'Pending'
        });

        await complaint.save();
        res.status(201).json({ message: 'Complaint created successfully', complaint });
    } catch (error) {
        console.error('Error creating complaint:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.getComplaintsByCustomer = async (req, res) => {
    try {
        const complaints = await Complaint.find({ customer: req.user.id })
            .populate('assignedTo', 'username technicianDetails.name') // Show assigned technician's name
            .sort({ createdAt: -1 }); // Newest complaints first
        res.json(complaints);
    } catch (error) {
        console.error('Error fetching customer complaints:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.updateComplaintByCustomer = async (req, res) => {
    const { complaintId } = req.params;
    const { complaintType, description, vehicleNumber } = req.body;
    try {
        const complaint = await Complaint.findOne({ _id: complaintId, customer: req.user.id });

        if (!complaint) {
            return res.status(404).json({ message: 'Complaint not found or not authorized' });
        }
        // Only allow updates if the complaint is still pending
        if (complaint.status !== 'Pending') {
            return res.status(400).json({ message: 'Complaint can only be updated if status is Pending' });
        }

        if (complaintType) complaint.complaintType = complaintType;
        if (description) complaint.description = description;
        if (vehicleNumber) complaint.vehicleNumber = vehicleNumber;

        await complaint.save();
        res.json({ message: 'Complaint updated successfully', complaint });
    } catch (error) {
        console.error('Error updating customer complaint:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.deleteComplaintByCustomer = async (req, res) => {
    const { complaintId } = req.params;
    try {
        const complaint = await Complaint.findOne({ _id: complaintId, customer: req.user.id });

        if (!complaint) {
            return res.status(404).json({ message: 'Complaint not found or not authorized' });
        }
        // Only allow deletion if the complaint is still pending
        if (complaint.status !== 'Pending') {
            return res.status(400).json({ message: 'Complaint can only be deleted if status is Pending' });
        }

        await Complaint.deleteOne({ _id: complaintId });
        res.json({ message: 'Complaint deleted successfully' });
    } catch (error) {
        console.error('Error deleting customer complaint:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// --- Admin Functions ---
exports.getAllComplaints = async (req, res) => {
    try {
        const complaints = await Complaint.find()
            .populate('customer', 'username customerDetails.name') // Show customer's name
            .populate('assignedTo', 'username technicianDetails.name') // Show assigned technician's name
            .sort({ createdAt: -1 });
        res.json(complaints);
    } catch (error) {
        console.error('Error fetching all complaints:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.assignTechnician = async (req, res) => {
    const { complaintId } = req.params;
    const { technicianId, adminNotes } = req.body;
    try {
        const complaint = await Complaint.findById(complaintId);
        if (!complaint) {
            return res.status(404).json({ message: 'Complaint not found' });
        }

        const technician = await User.findById(technicianId);
        if (!technician || technician.role !== 'technician') {
            return res.status(400).json({ message: 'Invalid technician ID' });
        }

        // Check if this technician has rejected this specific complaint before
        const hasRejectedBefore = complaint.rejectionHistory.some(history => history.technician.equals(technicianId));
        if (hasRejectedBefore) {
             // Admin can still force assign if they choose, but a warning can be shown in UI.
             // For now, let's allow it but clear previous rejection.
             console.log(`Warning: Technician ${technician.username} has previously rejected this complaint.`);
        }

        complaint.assignedTo = technicianId;
        complaint.status = 'Assigned'; // Status automatically becomes 'Assigned'
        if (adminNotes !== undefined) complaint.adminNotes = adminNotes;

        // Clear rejection history for this complaint upon successful assignment
        complaint.rejectionHistory = []; // Admin has reassigned, so previous rejections are superseded
        complaint.technicianNotes = ''; // Clear technician notes on new assignment


        await complaint.save();
        // Re-populate for response to send back updated assignedTo/customer details
        await complaint.populate('customer', 'username customerDetails.name');
        await complaint.populate('assignedTo', 'username technicianDetails.name');
        res.json({ message: 'Technician assigned successfully', complaint });
    } catch (error) {
        console.error('Error assigning technician:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Admin can manually change status, e.g., if a technician reports back offline, admin can mark it 'Pending' again
exports.updateComplaintStatusByAdmin = async (req, res) => {
    const { complaintId } = req.params;
    const { status, adminNotes } = req.body;
    try {
        const complaint = await Complaint.findById(complaintId);
        if (!complaint) {
            return res.status(404).json({ message: 'Complaint not found' });
        }

        // Admin can set any valid status
        const allowedAdminStatuses = ['Pending', 'Assigned', 'In Progress', 'Completed', 'Rejected'];
        if (status && allowedAdminStatuses.includes(status)) {
            complaint.status = status;
        } else {
            return res.status(400).json({ message: 'Invalid status update by admin' });
        }

        if (adminNotes !== undefined) complaint.adminNotes = adminNotes;

        // If admin changes status to Pending or Rejected, unassign technician
        if (status === 'Pending' || status === 'Rejected') {
            complaint.assignedTo = null;
        }

        await complaint.save();
        await complaint.populate('customer', 'username customerDetails.name');
        await complaint.populate('assignedTo', 'username technicianDetails.name');
        res.json({ message: 'Complaint status updated by admin', complaint });
    } catch (error) {
        console.error('Error updating complaint status by admin:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// --- Technician Functions ---
exports.getComplaintsAssignedToMe = async (req, res) => {
    try {
        const complaints = await Complaint.find({ assignedTo: req.user.id })
            .populate('customer', 'username customerDetails.name vehicleNumber') // Get relevant customer info
            .sort({ createdAt: -1 });
        res.json(complaints);
    } catch (error) {
        console.error('Error fetching technician assigned complaints:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.updateComplaintStatusByTechnician = async (req, res) => {
    const { complaintId } = req.params;
    const { status, technicianNotes, rejectionReason } = req.body;
    try {
        const complaint = await Complaint.findOne({ _id: complaintId, assignedTo: req.user.id });
        if (!complaint) {
            return res.status(404).json({ message: 'Complaint not found or not assigned to you' });
        }

        // Technician can only update to 'In Progress', 'Completed', or 'Rejected'
        const allowedTechnicianStatuses = ['In Progress', 'Completed', 'Rejected'];
        if (!allowedTechnicianStatuses.includes(status)) {
            return res.status(400).json({ message: 'Invalid status update by technician' });
        }

        complaint.status = status;
        if (technicianNotes !== undefined) complaint.technicianNotes = technicianNotes;

        if (status === 'Rejected') {
            complaint.assignedTo = null; // Unassign on rejection
            complaint.status = 'Pending'; // Change status back to Pending for admin to re-assign
            // Record the rejection
            complaint.rejectionHistory.push({
                technician: req.user.id,
                rejectionReason: rejectionReason || 'No specific reason provided'
            });
        }

        await complaint.save();
        await complaint.populate('customer', 'username customerDetails.name');
        await complaint.populate('assignedTo', 'username technicianDetails.name');
        res.json({ message: 'Complaint status updated by technician', complaint });
    } catch (error) {
        console.error('Error updating technician complaint status:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Technician can also just add notes without changing status
exports.addTechnicianNotes = async (req, res) => {
    const { complaintId } = req.params;
    const { technicianNotes } = req.body;
    try {
        const complaint = await Complaint.findOne({ _id: complaintId, assignedTo: req.user.id });
        if (!complaint) {
            return res.status(404).json({ message: 'Complaint not found or not assigned to you' });
        }
        if (technicianNotes !== undefined) complaint.technicianNotes = technicianNotes;
        await complaint.save();
        res.json({ message: 'Technician notes added', complaint });
    } catch (error) {
        console.error('Error adding technician notes:', error);
        res.status(500).json({ message: 'Server error' });
    }
};