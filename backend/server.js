
const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const invoiceEvents = require('./services/invoiceEvents');
const ActivityLogger = require('./services/ActivityLogger');

dotenv.config();
invoiceEvents.subscribe(new ActivityLogger());


const app = express();

app.use(cors());
app.use(express.json());
app.use('/api/health', require('./routes/healthRoutes'));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/invoices', require('./routes/invoiceRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/activity-log', require('./routes/activityRoutes'));
app.use(notFound);
app.use(errorHandler);

// Export the app object for testing
if (require.main === module) {
    connectDB();
    // If the file is run directly, start the server
    const PORT = process.env.PORT || 5001;
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  }


module.exports = app
