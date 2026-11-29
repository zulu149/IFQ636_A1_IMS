const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Invoice = require('../models/Invoice');

dotenv.config();

// PURPOSE:
// - Using purely random information will not provide data that allows descriptives & analytics 
//   to look like real analytics for business information.
// - The below provides realistic parameters to seeding customers 

// ============================================================
// STEP 0: SEED CONFIGURATION
// ============================================================

// Purpose:
// Define the global parameters governing synthetic customer
// and historical invoice generation.

const SEED_CONFIG = {
    customerCount: 40,       // Total synthetic business customers
    targetInvoiceCount: 1800, // Target number of historical invoices

    startDate: new Date('2023-11-01T00:00:00Z'), // Simulation start
    endDate: new Date('2026-10-31T23:59:59Z'),   // Simulation end

    randomSeed: 42           // Ensure reproducible randomisation
};

//====================================================
// STEP 1: DEFINE CUSTOMER POPULATION
//====================================================

// Define the number of customers belonging to each industry.
// The total population consists of 40 businesses.
const BUSINESS_TYPES = [
    { industry: 'Retail', count:8 },
    { industry: 'Hospitality', count:6 },
    { industry: 'Healthcare', count:6 },
    { industry: 'Construction', count:6 },
    { industry: 'Professional Services', count:8 },
    { industry: 'Logistics', count:6 },
];

// Define generic prefixes for generating syntehtic names
const BUSINESS_PREFIXES = [
    'Acacia', 'Banksia', 'Harbour', 'Summit',
    'Ironbark', 'Wattle', 'Cedar', 'Bluegum',
    'Horizon', 'Meridian', 'Pacific', 'Evergreen'
];

// Define indsutry-specific suffixes to ensure names are 
// consistent within industries
const BUSINESS_SUFFIXES = {
    Retail: ['Retail', 'Trading', 'Stores'],
    Hospitality: ['Hospitality', 'Dining', 'Catering'],
    Healthcare: ['Health', 'Medical', 'Care'],
    Construction: ['Construction', 'Building', 'Projects'],
    'Professional Services': ['Consulting', 'Advisory', 'Solutions'],
    Logistics: ['Logistics', 'Transport', 'Distribution']
};

// ============================================================
// STEP 2: DEFINE RANDOMISATION FUNCTIONS
// ============================================================

// Purpose:
// Generate reproducible random values for customer
// attributes, purchasing behaviour and invoice generatio

// Initialise random state using configured seed
let randomState = SEED_CONFIG.randomSeed;

// generate random decimal between 0 and 1 a 'linear congruential generator'
const random = () => {
    randomState = (
        1664525 * randomState + 1013904223
    ) >>> 0;    // convert to a 32-bit integer

    return randomState / 4294967296;    // normalise to [0, 1]
}

// generate a random DECIMAL within a specified range
// e.g., randomBetween(0.75, 0.99), can be used later when seeding invoices;
const randomBetween = (min, max) =>
    min + random() * (max - min);

// generate a random INTEGER within an INCLUSIVE range
// e.g., randomInteger(7, 45)
const randomInteger = (min, max) =>
    Math.floor(randomBetween(min, max + 1));

// randomly select one element rom an array
// this can be used to select a random 'BUSINESS_PREFIX' for seeding
const randomChoice = (array) => 
    array[randomInteger(0, array.length -1)]; 

// randomise the order of an array using 'Fisher-Yates shuffle'
// this can be used to shuffle 'BUSINESS-TYPES' when seeding the cusotmers
const shuffle = (array) => {
    const result = [...array];  // copy

    for (let i = result.length - 1; i > 0; i--) {
        const j = randomInteger(0, i);  // select random index
        [result[i], result[j]] = [result[j], result[i]];    // sdwap elements
    }

    return result;
};

// ============================================================
// STEP 3: DEFINE CUSTOMER BEHAVIOURAL PROFILES
// ============================================================

// Purpose:
// define customer segmenrts and behavioural param ranges
// used to simiulate realistic variation in pruchasing activity (i.e., not completely random)
// without the below, the random number generator above will seed noise, linear regression will not show much, 
// and descriptives will be hard to interpret.

const CUSTOMER_SEGMENTS = {
    highValue: {
        count: 8,                       // 20% of customers
        purchaseWeight: [3, 5],         // High purchase frequency
        spendingMultiplier: [1.5, 2.5]   // higher invoice values
    },

    regular: {
        count: 20,                       // 50% of customers
        purchaseWeight: [1, 2],         // moderate purchase frequency
        spendingMultiplier: [0.8, 1.2]   // typical invoice values
    },

    occasional: {
        count: 12,                       // 30% of customers
        purchaseWeight: [0.2, 0.6],     // low purchase frequency
        spendingMultiplier: [0.4, 0.8]   // lower invoice values
    }
};

// Define behaviour ranges separate from customer segment
const CUSTOMER_BEHAVIOUR = {
    paymentReliability: [0.75,0.99], // probability of eventual payment
    averagePaymentDelay: [7,45],    // average days from invoice
    initialCustomers: 10,           // customers active at simulation start (i.e., business inception)
    acquisitionMonth: [1,35]        // subsequent customer acquisition window
};

// ============================================================
// STEP 4: GENERATE CUSTOMERS
// ============================================================

// Purpose:
// Generate synthetic business identities and individual
// behavioural profiles using the predefined simulation parameters in [STEPS 1-3]

const generateCustomers = () => {
    const customers = [];    // store generated customers

    // expand industry definitions into 40 unique assignments
    const industries = shuffle(
        BUSINESS_TYPES.flatMap(({ industry, count }) =>
            Array(count).fill(industry)
        )
    );

    // expand segment defs into 40 unique assignments
    const segments = shuffle(
        Object.entries(CUSTOMER_SEGMENTS).flatMap(
            ([segment, profile]) =>
                Array(profile.count).fill(segment)
        )
    );

    // console.log('Industry count:', industries.length);
    // console.log('Segment count:', segments.length);
    // console.log('Expected count:', SEED_CONFIG.customerCount);

    // Generate an individual profile for each customer.
    for (let i = 0; i < SEED_CONFIG.customerCount; i++) {

        const industry = industries[i];
        const segment = segments[i];
        const profile = CUSTOMER_SEGMENTS[segment];

        // Generate a synthetic business identity.
        const name = [
            randomChoice(BUSINESS_PREFIXES),
            randomChoice(BUSINESS_SUFFIXES[industry]),
            `Demo ${i + 1}` // Ensure unique synthetic names
        ].join(' ');

        const email = `seed.customer.${i + 1}@example.com`;

        // Initial customers are active from month zero.
        // Remaining customers join throughout the simulation.
        const acquisitionMonth =
            i < CUSTOMER_BEHAVIOUR.initialCustomers
                ? 0
                : randomInteger(
                    ...CUSTOMER_BEHAVIOUR.acquisitionMonth
                );

        // Construct the individual customer object.
        const customer = {
            name,
            email,
            role: 'customer',
            industry,
            segment,
            acquisitionMonth,

            purchaseWeight: randomBetween(
                ...profile.purchaseWeight
            ),

            spendingMultiplier: randomBetween(
                ...profile.spendingMultiplier
            ),

            paymentReliability: randomBetween(
                ...CUSTOMER_BEHAVIOUR.paymentReliability
            ),

            averagePaymentDelay: randomInteger(
                ...CUSTOMER_BEHAVIOUR.averagePaymentDelay
            )
        };

        customers.push(customer); // Append customer to population
    }

    return customers;
};

// STEP 5: PERSIST CUSTOMERS IN MONGODB

const persistCustomers = async (customers) => {

    const password = process.env.SEED_CUSTOMER_PASSWORD;

    // Validate environment configuration
    if (!password) {
        throw new Error('SEED_CUSTOMER_PASSWORD is not configured');
    }

    const persistedCustomers = [];

    for (const customer of customers) {

        // Check whether the customer already exists
        let user = await User.findOne({
            email: customer.email
        });

        // Create customer if they do not exist
        if (!user) {
            user = await User.create({
                name: customer.name,
                email: customer.email,
                password: password,
                role: 'customer'
            });

            console.log(`Created: ${customer.name}`);

        } else {

            // Prevent reuse of a non-customer account
            if (user.role !== 'customer') {
                throw new Error(`Unexpected role for ${customer.email}`);
            }

            console.log(`Already exists: ${customer.name}`);
        }

        // Associate MongoDB ID with behavioural profile
        persistedCustomers.push({
            ...customer,
            userId: user._id
        });
    }

    return persistedCustomers;
};

// STEP 6: EXECUTE CUSTOMER SEEDING

const seedCustomers = async () => {

    try {
        await connectDB();

        const customers = generateCustomers();

        const persistedCustomers = await persistCustomers(customers);

        console.log(
            `Successfully seeded ${persistedCustomers.length} customers`
        );

    } catch (error) {
        console.error('Customer seeding failed:', error.message);
        process.exitCode = 1;

    } finally {
        await mongoose.disconnect();
    }
};

// Only execute when this script is run directly
if (require.main === module) {
    seedCustomers();
}

// Allow other scripts to reuse customer generation
module.exports = { generateCustomers };