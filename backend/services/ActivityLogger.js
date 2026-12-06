const ActivityLog = require('../models/ActivityLog');

class ActivityLogger {
    async update(event) {
        try {
            await ActivityLog.create({
                user: event.user._id,
                userName: event.user.name,
                action: event.action,
                invoice: event.invoice._id,
                invoiceNumber: event.invoice.invoiceNumber,
            });
        } catch (error) {
            console.error('Activity log failed:', error.message);
        }
    }
}

module.exports = ActivityLogger;
