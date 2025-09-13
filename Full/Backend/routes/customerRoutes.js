const express = require('express');
const router = express.Router();
const customerController = require('../controllers/customerController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/register', customerController.customerRegister);
router.post('/login', customerController.customerLogin);

// The old /dashboard route is now effectively replaced by /profile for data.
// If you want a simple message, you could still have it:
// router.get('/dashboard', authMiddleware(['customer']), customerController.getDashboard);

module.exports = router;