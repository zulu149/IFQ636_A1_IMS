const ActivityLog = require('../models/ActivityLog');

const getActivity = async (req, res) => {
    try {
        const activity = await ActivityLog.find().sort({ createdAt: -1 });
        res.json(activity);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { getActivity };
