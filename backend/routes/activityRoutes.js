const express = require('express');
const { getActivity } = require('../controllers/activityController');
const { protect, authorize } = require('../middleware/authMiddleware');
const router = express.Router();

router.get('/', protect, authorize('admin'), getActivity);

module.exports = router;
