
const express = require('express');
const { getCustomers, getUsers, getUserById, createUser, updateUser, deleteUser } = require('../controllers/userController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { validateUser, validateUserId } = require('../validators/userValidators');
const router = express.Router();

router.use(protect, authorize('admin'));
router.get('/customers', getCustomers);
router.route('/')
    .get(getUsers)
    .post(validateUser, createUser);
router.route('/:id')
    .get(validateUserId, getUserById)
    .put(validateUserId, validateUser, updateUser)
    .delete(validateUserId, deleteUser);

module.exports = router;
