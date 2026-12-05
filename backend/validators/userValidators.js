const mongoose = require('mongoose');
const { respond } = require('./validationHelpers');
const { normaliseEmail, checkName, checkEmail, checkPassword } = require('./authValidators');

const ROLES = ['admin', 'customer'];

const validateUser = (req, res, next) => {
    normaliseEmail(req.body);
    const { name, email, password, role } = req.body;
    const errors = {};

    checkName(name, errors);
    checkEmail(email, errors);
    if (!ROLES.includes(role)) errors.role = 'Select a valid role';
    if (req.method === 'POST' || password) checkPassword(password, errors);

    respond(res, next, errors);
};

const validateUserId = (req, res, next) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(404).json({ message: 'User not found' });
    }
    next();
};

module.exports = { validateUser, validateUserId };
