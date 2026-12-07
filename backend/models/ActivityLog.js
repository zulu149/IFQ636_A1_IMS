const mongoose = require('mongoose');

const ACTIVITY_ACTIONS = ['created', 'updated', 'deleted', 'issued', 'voided', 'payment_submitted', 'payment_confirmed', 'payment_rejected'];

const activityLogSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    userName: { type: String, required: true },
    action: { type: String, enum: ACTIVITY_ACTIONS, required: true },
    invoice: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice', required: true },
    invoiceNumber: { type: String, required: true },
}, { timestamps: true });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
