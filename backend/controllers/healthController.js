const mongoose = require('mongoose');
const instanceInfo = require('../services/instanceInfo');

// GET /api/health: the load balancer's health check, and a way to see which
// EC2 instance answered a request. Answers 503 while the database is unreachable,
// so the load balancer stops sending users to an instance that cannot serve them.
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
