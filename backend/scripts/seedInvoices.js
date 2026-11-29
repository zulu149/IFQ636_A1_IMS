
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('../config/db');

const User = require('../models/User');
const Invoice = require('../models/Invoice');
const { generateCustomers } = require('./seedCustomers');

dotenv.config();


// ============================================================
// STEP 0: SIMULATION CONFIGURATION
// ============================================================

const SEED_CONFIG = {
    targetInvoiceCount: 1800,
    customerCount: 40,
    startDate: new Date('2023-11-01T00:00:00Z'),
    endDate: new Date('2026-10-31T23:59:59.999Z'),
    simulationMonths: 36,
    randomSeed: 43,
    taxRate: 10,
    paymentTerms: [14, 30, 60],
    batchSize: 50,
    draftProbability: 0.03,
    voidProbability: 0.02,
    seedPrefix: 'synthetic-invoice-v1:'
};


// ============================================================
// STEP 1: RANDOMISATION AND UTILITY FUNCTIONS
// ============================================================

let randomState = SEED_CONFIG.randomSeed;

// Seeded Linear Congruential Generator
const random = () => {
    randomState = (
        1664525 * randomState + 1013904223
    ) >>> 0;

    return randomState / 4294967296;
};

// Generate random continuous values
const randomBetween = (min, max) =>
    min + random() * (max - min);

// Generate random integers
const randomInteger = (min, max) =>
    Math.floor(randomBetween(min, max + 1));

// Randomly select an array element
const randomChoice = (array) =>
    array[randomInteger(0, array.length - 1)];

// Round financial values to two decimal places
const round2 = (value) =>
    Math.round(value * 100) / 100;

// Add days to a date without modifying the original
const addDays = (date, days) =>
    new Date(date.getTime() + days * 86400000);


// ============================================================
// STEP 2: RETRIEVE CUSTOMER PROFILES
// ============================================================

const retrieveCustomers = async () => {

    // Reconstruct the original behavioural profiles
    const profiles = generateCustomers();

    // Retrieve corresponding MongoDB user accounts
    const users = await User.find({
        email: {
            $in: profiles.map(customer => customer.email)
        },
        role: 'customer'
    }).lean();

    // Map email addresses to MongoDB user objects
    const userMap = new Map(
        users.map(user => [user.email, user])
    );

    // Associate each profile with its MongoDB ID
    const customers = profiles.map(profile => {

        const user = userMap.get(profile.email);

        if (!user) {
            throw new Error(
                `Customer not found: ${profile.email}`
            );
        }

        if (user.name !== profile.name) {
            throw new Error(
                `Customer profile mismatch: ${profile.email}`
            );
        }

        return {
            ...profile,
            userId: user._id
        };
    });

    if (customers.length !== SEED_CONFIG.customerCount) {
        throw new Error('Unexpected customer population size');
    }

    return customers;
};


// ============================================================
// STEP 3: DEFINE SERVICES AND PRICING
// ============================================================

const SERVICES = [
    {
        description: 'Business consultation',
        priceRange: [150, 300]
    },
    {
        description: 'Technical support',
        priceRange: [80, 150]
    },
    {
        description: 'Software configuration',
        priceRange: [250, 600]
    },
    {
        description: 'Data analysis services',
        priceRange: [200, 500]
    },
    {
        description: 'Project management services',
        priceRange: [150, 350]
    },
    {
        description: 'System maintenance',
        priceRange: [100, 250]
    },
    {
        description: 'Professional training',
        priceRange: [250, 600]
    },
    {
        description: 'Business process review',
        priceRange: [300, 750]
    },
    {
        description: 'Reporting services',
        priceRange: [100, 350]
    },
    {
        description: 'Administrative support',
        priceRange: [50, 120]
    }
];


// ============================================================
// STEP 4: MODEL BUSINESS GROWTH AND SEASONALITY
// ============================================================

// January to December seasonal multipliers
const SEASONALITY = [
    0.75,  // January
    0.90,  // February
    1.05,  // March
    0.95,  // April
    1.00,  // May
    1.20,  // June
    0.90,  // July
    1.00,  // August
    1.05,  // September
    1.10,  // October
    1.15,  // November
    0.85   // December
];

const generateMonthlyVolumes = () => {

    const months = [];

    for (let i = 0; i < SEED_CONFIG.simulationMonths; i++) {

        const date = new Date(SEED_CONFIG.startDate);

        date.setUTCMonth(date.getUTCMonth() + i);

        // Gradual underlying business growth
        const growth = 0.65 + (
            i / (SEED_CONFIG.simulationMonths - 1)
        );

        // Seasonal adjustment
        const seasonality = SEASONALITY[date.getUTCMonth()];

        // Random monthly variation
        const noise = randomBetween(0.85, 1.15);

        // Combined relative monthly invoice volume
        const weight = growth * seasonality * noise;

        months.push({
            monthIndex: i,
            date,
            weight
        });
    }

    // Calculate total relative weight
    const totalWeight = months.reduce(
        (sum, month) => sum + month.weight,
        0
    );

    // Allocate invoices proportionally across months
    months.forEach(month => {

        const exactCount =
            (month.weight / totalWeight) *
            SEED_CONFIG.targetInvoiceCount;

        month.invoiceCount = Math.floor(exactCount);
        month.remainder = exactCount - month.invoiceCount;
    });

    // Account for rounding differences
    const allocated = months.reduce(
        (sum, month) => sum + month.invoiceCount,
        0
    );

    const remaining =
        SEED_CONFIG.targetInvoiceCount - allocated;

    // Allocate remaining invoices using largest remainders
    const ranked = [...months].sort(
        (a, b) => b.remainder - a.remainder
    );

    for (let i = 0; i < remaining; i++) {
        ranked[i].invoiceCount++;
    }

    return months;
};


// ============================================================
// STEP 5: ALLOCATE INVOICES TO CUSTOMERS
// ============================================================

const selectCustomer = (customers, monthIndex) => {

    // Only select customers acquired by this month
    const activeCustomers = customers.filter(
        customer => customer.acquisitionMonth <= monthIndex
    );

    if (!activeCustomers.length) {
        throw new Error('No active customers available');
    }

    // Calculate total purchase weight
    const totalWeight = activeCustomers.reduce(
        (sum, customer) => sum + customer.purchaseWeight,
        0
    );

    // Weighted random selection
    let selection = random() * totalWeight;

    for (const customer of activeCustomers) {

        selection -= customer.purchaseWeight;

        if (selection < 0) {
            return customer;
        }
    }

    // Fallback for floating-point rounding
    return activeCustomers[activeCustomers.length - 1];
};


// ============================================================
// STEP 6: GENERATE INVOICE LINE ITEMS
// ============================================================

const generateLineItems = (customer) => {

    const items = [];
    const itemCount = randomInteger(1, 5);

    for (let i = 0; i < itemCount; i++) {

        const service = randomChoice(SERVICES);

        const quantity = randomInteger(1, 4);

        const basePrice = randomBetween(
            ...service.priceRange
        );

        // Apply customer-specific spending behaviour
        const unitPrice = round2(
            basePrice * customer.spendingMultiplier
        );

        items.push({
            description: service.description,
            quantity,
            unitPrice
        });
    }

    return items;
};


// ============================================================
// STEP 7: CALCULATE FINANCIAL VALUES
// ============================================================

const calculateFinancials = (items) => {

    const subtotal = round2(
        items.reduce(
            (sum, item) =>
                sum + item.quantity * item.unitPrice,
            0
        )
    );

    const tax = round2(
        subtotal * SEED_CONFIG.taxRate / 100
    );

    const total = round2(subtotal + tax);

    return {
        subtotal,
        tax,
        total
    };
};


// ============================================================
// STEP 8: GENERATE INVOICE DATES
// ============================================================

const generateInvoiceDate = (monthDate) => {

    const year = monthDate.getUTCFullYear();
    const month = monthDate.getUTCMonth();

    // Determine the number of days in the month
    const daysInMonth = new Date(
        Date.UTC(year, month + 1, 0)
    ).getUTCDate();

    return new Date(Date.UTC(
        year,
        month,
        randomInteger(1, daysInMonth),
        randomInteger(8, 17),
        randomInteger(0, 59)
    ));
};


// ============================================================
// STEP 9: SIMULATE PAYMENT BEHAVIOUR
// ============================================================

const PAYMENT_METHODS = [
    'bank_transfer',
    'card',
    'paypal',
    'other'
];

const generatePayment = (
    customer,
    issueDate,
    total,
    invoiceIndex
) => {

    const outcome = random();

    // Some invoices remain drafts
    if (outcome < SEED_CONFIG.draftProbability) {
        return {
            status: 'draft',
            payment: undefined,
            updatedAt: issueDate
        };
    }

    // Some invoices are voided
    if (
        outcome <
        SEED_CONFIG.draftProbability +
        SEED_CONFIG.voidProbability
    ) {
        return {
            status: 'void',
            payment: undefined,
            updatedAt: issueDate
        };
    }

    // Simulate whether the customer eventually pays
    if (random() > customer.paymentReliability) {
        return {
            status: 'issued',
            payment: undefined,
            updatedAt: issueDate
        };
    }

    // Generate a customer-specific payment delay
    const paymentDelay = Math.max(
        1,
        Math.round(
            customer.averagePaymentDelay *
            randomBetween(0.5, 1.5)
        )
    );

    const paidOn = addDays(issueDate, paymentDelay);

    const submittedAt = addDays(
        paidOn,
        randomInteger(0, 2)
    );

    const reviewedAt = addDays(
        submittedAt,
        randomInteger(0, 5)
    );

    // Payment not submitted within the observation period
    if (submittedAt > SEED_CONFIG.endDate) {
        return {
            status: 'issued',
            payment: undefined,
            updatedAt: issueDate
        };
    }

    // Construct payment record
    const payment = {
        amount: total,
        method: randomChoice(PAYMENT_METHODS),
        reference: `SEED-PAY-${invoiceIndex}`,
        paidOn,
        submittedAt
    };

    // Submitted but not yet reviewed
    if (reviewedAt > SEED_CONFIG.endDate) {
        return {
            status: 'payment_submitted',
            payment,
            updatedAt: submittedAt
        };
    }

    // Payment successfully reviewed
    payment.reviewedAt = reviewedAt;

    return {
        status: 'paid',
        payment,
        updatedAt: reviewedAt
    };
};


// ============================================================
// STEP 10: GENERATE COMPLETE INVOICE POPULATION
// ============================================================

const generateInvoices = (customers, adminId) => {

    const invoices = [];

    const months = generateMonthlyVolumes();

    let invoiceIndex = 1;

    for (const month of months) {

        for (let i = 0; i < month.invoiceCount; i++) {

            // Select an active customer
            const customer = selectCustomer(
                customers,
                month.monthIndex
            );

            // Generate dates
            const issueDate = generateInvoiceDate(month.date);

            const paymentTerms = randomChoice(
                SEED_CONFIG.paymentTerms
            );

            const dueDate = addDays(issueDate, paymentTerms);

            // Generate invoice line items
            const items = generateLineItems(customer);

            // Calculate financial values
            const financials = calculateFinancials(items);

            // Simulate payment behaviour
            const paymentResult = generatePayment(
                customer,
                issueDate,
                financials.total,
                invoiceIndex
            );

            // Unique seed marker to prevent duplicate insertion
            const seedMarker =
                SEED_CONFIG.seedPrefix +
                String(invoiceIndex).padStart(4, '0');

            // Construct invoice object
            const invoice = {
                customer: customer.userId,
                createdBy: adminId,
                items,

                taxRate: SEED_CONFIG.taxRate,

                subtotal: financials.subtotal,
                tax: financials.tax,
                total: financials.total,

                issueDate:
                    paymentResult.status === 'draft'
                        ? undefined
                        : issueDate,

                dueDate,
                status: paymentResult.status,
                payment: paymentResult.payment,

                notes: seedMarker,

                createdAt: issueDate,
                updatedAt: paymentResult.updatedAt
            };

            invoices.push(invoice);

            invoiceIndex++;
        }
    }

    // Validate the final invoice count
    if (invoices.length !== SEED_CONFIG.targetInvoiceCount) {
        throw new Error('Generated invoice count is incorrect');
    }

    return invoices;
};


// ============================================================
// STEP 11: PERSIST INVOICES IN MONGODB
// ============================================================

const persistInvoices = async (invoices) => {

    // Retrieve previously seeded invoices
    const existing = await Invoice.find({
        notes: {
            $regex: '^' + SEED_CONFIG.seedPrefix
        }
    }).select('notes').lean();

    const existingMarkers = new Set(
        existing.map(invoice => invoice.notes)
    );

    if (existingMarkers.size !== existing.length) {
        throw new Error('Duplicate seed markers already exist');
    }

    // Exclude invoices that have already been persisted
    const pending = invoices.filter(
        invoice => !existingMarkers.has(invoice.notes)
    );

    console.log(`Existing seeded invoices: ${existing.length}`);
    console.log(`New invoices to create: ${pending.length}`);

    let completed = 0;

    // Process invoices in batches
    for (
        let i = 0;
        i < pending.length;
        i += SEED_CONFIG.batchSize
    ) {

        const batch = pending.slice(
            i,
            i + SEED_CONFIG.batchSize
        );

        // Create individual documents to preserve middleware
        const results = await Promise.allSettled(
            batch.map(invoice => Invoice.create(invoice))
        );

        const failures = results.filter(
            result => result.status === 'rejected'
        );

        completed += results.filter(
            result => result.status === 'fulfilled'
        ).length;

        console.log(
            `Created ${completed} / ${pending.length} new invoices`
        );

        if (failures.length) {
            throw new Error(
                `${failures.length} invoice insertions failed: ` +
                failures[0].reason.message
            );
        }
    }

    return completed;
};


// ============================================================
// STEP 12: VERIFY SEEDED DATA
// ============================================================

const verifyInvoices = async () => {

    const match = {
        notes: {
            $regex: '^' + SEED_CONFIG.seedPrefix
        }
    };

    const count = await Invoice.countDocuments(match);

    // Summarise persisted invoices by status
    const statusSummary = await Invoice.aggregate([
        { $match: match },
        {
            $group: {
                _id: '$status',
                count: { $sum: 1 },
                totalValue: { $sum: '$total' }
            }
        },
        { $sort: { _id: 1 } }
    ]);

    console.log('\nINVOICE SEEDING SUMMARY');
    console.log('Total seeded invoices:', count);

    console.table(statusSummary.map(row => ({
        status: row._id,
        count: row.count,
        totalValue: round2(row.totalValue)
    })));

    if (count !== SEED_CONFIG.targetInvoiceCount) {
        throw new Error('Persisted invoice count is incorrect');
    }
};


// ============================================================
// STEP 13: EXECUTE SEEDING PROCESS
// ============================================================

const seedInvoices = async () => {

    try {

        // Validate database configuration
        if (!process.env.SEED_DB_NAME) {
            throw new Error('SEED_DB_NAME is not configured');
        }

        if (!process.env.ADMIN_EMAIL) {
            throw new Error('ADMIN_EMAIL is not configured');
        }

        await connectDB();

        // Prevent seeding an unintended database
        if (
            mongoose.connection.name !==
            process.env.SEED_DB_NAME
        ) {
            throw new Error(
                `Unexpected database: ${mongoose.connection.name}`
            );
        }

        console.log(
            'Target database:',
            mongoose.connection.name
        );

        // Retrieve administrator account
        const admin = await User.findOne({
            email: process.env.ADMIN_EMAIL.trim().toLowerCase(),
            role: 'admin'
        });

        if (!admin) {
            throw new Error('Administrator account not found');
        }

        // Retrieve existing customers and behavioural profiles
        const customers = await retrieveCustomers();

        console.log(
            `Retrieved ${customers.length} customer profiles`
        );

        // Generate synthetic invoices
        const invoices = generateInvoices(
            customers,
            admin._id
        );

        console.log(
            `Generated ${invoices.length} synthetic invoices`
        );

        // Persist invoices
        await persistInvoices(invoices);

        // Verify persisted dataset
        await verifyInvoices();

        console.log('\nInvoice seeding completed successfully');

    } catch (error) {

        console.error(
            'Invoice seeding failed:',
            error.message
        );

        process.exitCode = 1;

    } finally {

        await mongoose.disconnect();
    }
};

seedInvoices();