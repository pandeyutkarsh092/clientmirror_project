const express = require('express');
const { getProjectActivities } = require('../controllers/activityController.js');
const protect = require('../middleware/authMiddleware.js');

const router = express.Router({ mergeParams: true });

router.get('/', protect, getProjectActivities);

module.exports = router;
