const express = require('express');
const router = express.Router();
const technicianController = require('../controllers/technicianController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/login', technicianController.technicianLogin);

router.get('/dashboard', authMiddleware(['technician']), technicianController.getDashboard);

module.exports = router;
