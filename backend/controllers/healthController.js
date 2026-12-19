const mongoose = require('mongoose');
const instanceInfo = require('../services/instanceInfo');

const getHealth = async (req, res) => {
    const database = mongoose.STATES[mongoose.connection.readyState];
    const healthy = database === 'connected';
    const info = await instanceInfo.get();

    res.set('Cache-Control', 'no-store');
    res.status(healthy ? 200 : 503).json({
        status: healthy ? 'ok' : 'unavailable',
        ...info,
        database,
    });
};

module.exports = { getHealth };
