// models/Complaint.js
const mongoose = require('mongoose');

const complaintSchema = new mongoose.Schema({
    customer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User', // Reference to the User who created the complaint
        required: true
    },
    vehicleNumber: {
        type: String,
        required: true // Customer will provide this when creating a complaint
    },
    complaintType: {
        type: String,
        required: true,
        enum: [
            'Battery Issue',
            'Motor Fault',
            'Charging Problem',
            'Braking System',
            'Tire Issue',
            'Software Glitch',
            'Noise/Vibration',
            'Other'
        ]
    },
    description: {
        type: String,
        required: true
    },
    status: {
        type: String,
        enum: ['Pending', 'Assigned', 'In Progress', 'Completed', 'Rejected'],
        default: 'Pending'
    },
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User', // Reference to the Technician assigned
        default: null
    },
    adminNotes: {
        type: String
    },
    technicianNotes: {
        type: String
    },
    // To handle re-assignment after rejection
    rejectionHistory: [
        {
            technician: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
            rejectionReason: String,
            rejectedAt: { type: Date, default: Date.now }
        }
    ]
}, { timestamps: true }); // Automatically adds createdAt and updatedAt fields

module.exports = mongoose.model('Complaint', complaintSchema);