const User = require('../models/User');
const Invoice = require('../models/Invoice');

const USER_FIELDS = 'name email role organization address';

const toResponse = ({ _id, name, email, role, organization, address }) => ({ _id, name, email, role, organization, address });

const notFound = (res) => res.status(404).json({ message: 'User not found' });

const emailTaken = (res) => res.status(400).json({
    message: 'Validation failed',
    errors: { email: 'Email is already in use' },
});

const getCustomers = async (req, res) => {
    try {
        const customers = await User.find({ role: 'customer' }).select('name email').sort({ name: 1 });
        res.json(customers);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getUsers = async (req, res) => {
    try {
        const users = await User.find().select(USER_FIELDS).sort({ name: 1 });
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getUserById = async (req, res) => {
    try {
        const user = await User.findById(req.params.id).select(USER_FIELDS);
        if (!user) return notFound(res);
        res.json(user);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const createUser = async (req, res) => {
    const { name, email, password, role } = req.body;
    try {
        if (await User.exists({ email })) return emailTaken(res);

        const user = await User.create({ name: name.trim(), email, password, role });
        res.status(201).json(toResponse(user));
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const updateUser = async (req, res) => {
    const { name, email, password, role } = req.body;
    try {
        const user = await User.findById(req.params.id);
        if (!user) return notFound(res);
        if (user._id.equals(req.user._id) && role !== user.role) {
            return res.status(409).json({ message: 'You cannot change your own role' });
        }
        if (await User.exists({ email, _id: { $ne: user._id } })) return emailTaken(res);

        user.set({ name: name.trim(), email, role });
        if (password) user.password = password;
        await user.save();
        res.json(toResponse(user));
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const deleteUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return notFound(res);
        if (user._id.equals(req.user._id)) {
            return res.status(409).json({ message: 'You cannot delete your own account here' });
        }
        if (await Invoice.exists({ customer: user._id })) {
            return res.status(409).json({ message: 'This user has invoices and cannot be deleted' });
        }

        await user.deleteOne();
        res.json({ message: 'User deleted', id: user._id });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { getCustomers, getUsers, getUserById, createUser, updateUser, deleteUser };
