const { expect } = require('chai');
const sinon = require('sinon');
const User = require('../models/User');
const Invoice = require('../models/Invoice');
const { getUsers, updateUser, deleteUser } = require('../controllers/userController');

//=======================================================================================//
//                              getUsers                                                 //
//=======================================================================================//

describe('getUsers()', () => {

    let testUsers, testQuery, req, res;

    beforeEach(() => {

        testUsers = [
            {
                _id: 'user1',
                name: 'Users name 1',
                email: 'User1@example.com',
                role: 'admin'
            },
            {
                _id: 'user2',
                name: 'Users name 2',
                email: 'User2@example.com',
                role: 'customer'
            }
        ];

        req = {};

        res = {
            status: sinon.stub().returnsThis(),
            json: sinon.spy()
        };

        testQuery = {
            select: sinon.stub().returnsThis(),
            sort: sinon.stub()
        };

        sinon.stub(User, 'find').returns(testQuery);

    });

    afterEach(() => {
        sinon.restore();
    });

    // Meso 1 — Successfully retrieve users
    it('should successfully retrieve users', async () => {

    // Arrange
    testQuery.sort.resolves(testUsers);

    // Act
    await getUsers(req, res);

    // Assert
    expect(User.find.calledOnce).to.be.true;
    expect(testQuery.select.calledOnceWithExactly(
        'name email role organization address'
    )).to.be.true;
    expect(testQuery.sort.calledOnceWithExactly({ name: 1 })).to.be.true;
    expect(res.json.calledOnceWithExactly(testUsers)).to.be.true;

});

    // Meso 2 — Handle database query failure
    it('should return 500 when the database query fails', async () => {

    // Arrange
    testQuery.sort.rejects(new Error('Database error'));

    // Act
    await getUsers(req, res);

    // Assert
    expect(res.status.calledOnceWithExactly(500)).to.be.true;
    expect(res.json.calledOnceWithExactly({
        message: 'Database error'
    })).to.be.true;

});

});

//=======================================================================================//
//                              updateUser                                               //
//=======================================================================================//

describe('updateUser()', () => {

    let testUser, req, res;

    beforeEach(() => {

        testUser = {
            _id: {
                equals: sinon.stub().returns(false)
            },
            name: 'Users name 1',
            email: 'User1@example.com',
            role: 'customer',
            organization: 'Organization 1',
            address: 'Address 1',
            set: sinon.stub(),
            save: sinon.stub().resolves()
        };

        req = {
            params: {
                id: 'user1'
            },
            user: {
                _id: 'admin1'
            },
            body: {
                name: 'Updated user name',
                email: 'UpdatedUser@example.com',
                role: 'customer',
                password: 'UpdatedPassword123'
            }
        };

        res = {
            status: sinon.stub().returnsThis(),
            json: sinon.spy()
        };

        sinon.stub(User, 'findById').resolves(testUser);
        sinon.stub(User, 'exists').resolves(false);

    });

    afterEach(() => {
        sinon.restore();
    });

    // Meso 1 — Successfully update user
    it('should successfully update user', async () => {

        // Arrange
        testUser.set.callsFake((fields) => {
            Object.assign(testUser, fields);
        });

        // Act
        await updateUser(req, res);

        // Assert
        expect(User.findById.calledOnceWithExactly(req.params.id)).to.be.true;
        expect(testUser.set.calledOnceWithExactly({
            name: req.body.name.trim(),
            email: req.body.email,
            role: req.body.role
        })).to.be.true;
        expect(testUser.password).to.equal(req.body.password);
        expect(testUser.save.calledOnce).to.be.true;
        expect(res.json.calledOnceWithExactly({
            _id: testUser._id,
            name: req.body.name.trim(),
            email: req.body.email,
            role: req.body.role,
            organization: testUser.organization,
            address: testUser.address
        })).to.be.true;

    });

    // Meso 2 — Handle user not found
    it('should return 404 when user is not found', async () => {

        // Arrange
        User.findById.resolves(null);

        // Act
        await updateUser(req, res);

        // Assert
        expect(res.status.calledOnceWithExactly(404)).to.be.true;
        expect(res.json.calledOnceWithExactly({
            message: 'User not found'
        })).to.be.true;
        expect(User.exists.notCalled).to.be.true;
        expect(testUser.save.notCalled).to.be.true;

    });

    // Meso 3 — Prevent changing own role
    it('should return 409 when user attempts to change own role', async () => {

        // Arrange
        testUser._id.equals.returns(true);
        req.body.role = 'admin';

        // Act
        await updateUser(req, res);

        // Assert
        expect(res.status.calledOnceWithExactly(409)).to.be.true;
        expect(res.json.calledOnceWithExactly({
            message: 'You cannot change your own role'
        })).to.be.true;
        expect(User.exists.notCalled).to.be.true;
        expect(testUser.set.notCalled).to.be.true;
        expect(testUser.save.notCalled).to.be.true;

    });

    // Meso 4 — Prevent duplicate email
    it('should return 400 when email is already in use', async () => {

        // Arrange
        User.exists.resolves(true);

        // Act
        await updateUser(req, res);

        // Assert
        expect(User.exists.calledOnceWithExactly({
            email: req.body.email,
            _id: { $ne: testUser._id }
        })).to.be.true;
        expect(res.status.calledOnceWithExactly(400)).to.be.true;
        expect(res.json.calledOnceWithExactly({
            message: 'Validation failed',
            errors: { email: 'Email is already in use' }
        })).to.be.true;
        expect(testUser.set.notCalled).to.be.true;
        expect(testUser.save.notCalled).to.be.true;

    });

    // Meso 5 — Handle database failure
    it('should return 500 when database operation fails', async () => {

        // Arrange
        testUser.save.rejects(new Error('Database error'));

        // Act
        await updateUser(req, res);

        // Assert
        expect(testUser.save.calledOnce).to.be.true;
        expect(res.status.calledOnceWithExactly(500)).to.be.true;
        expect(res.json.calledOnceWithExactly({
            message: 'Database error'
        })).to.be.true;

    });

});

//=======================================================================================//
//                              deleteUser                                               //
//=======================================================================================//

describe('deleteUser()', () => {

    let testUser, req, res;

    beforeEach(() => {

        testUser = {
            _id: {
                equals: sinon.stub().returns(false)
            },
            deleteOne: sinon.stub().resolves()
        };

        req = {
            params: {
                id: 'user1'
            },
            user: {
                _id: 'admin1'
            }
        };

        res = {
            status: sinon.stub().returnsThis(),
            json: sinon.spy()
        };

        sinon.stub(User, 'findById').resolves(testUser);
        sinon.stub(Invoice, 'exists').resolves(false);

    });

    afterEach(() => {
        sinon.restore();
    });

    // Meso 1 — Successfully delete user
    it('should successfully delete user', async () => {

        // Act
        await deleteUser(req, res);

        // Assert
        expect(User.findById.calledOnceWithExactly(req.params.id)).to.be.true;
        expect(Invoice.exists.calledOnceWithExactly({
            customer: testUser._id
        })).to.be.true;
        expect(testUser.deleteOne.calledOnce).to.be.true;
        expect(res.json.calledOnceWithExactly({
            message: 'User deleted',
            id: testUser._id
        })).to.be.true;

    });

    // Meso 2 — Handle user not found
    it('should return 404 when user is not found', async () => {

        // Arrange
        User.findById.resolves(null);

        // Act
        await deleteUser(req, res);

        // Assert
        expect(res.status.calledOnceWithExactly(404)).to.be.true;
        expect(res.json.calledOnceWithExactly({
            message: 'User not found'
        })).to.be.true;
        expect(Invoice.exists.notCalled).to.be.true;
        expect(testUser.deleteOne.notCalled).to.be.true;

    });

    // Meso 3 — Prevent deleting own account
    it('should return 409 when user attempts to delete own account', async () => {

        // Arrange
        testUser._id.equals.returns(true);

        // Act
        await deleteUser(req, res);

        // Assert
        expect(res.status.calledOnceWithExactly(409)).to.be.true;
        expect(res.json.calledOnceWithExactly({
            message: 'You cannot delete your own account here'
        })).to.be.true;
        expect(Invoice.exists.notCalled).to.be.true;
        expect(testUser.deleteOne.notCalled).to.be.true;

    });

    // Meso 4 — Prevent deleting user with existing invoices
    it('should return 409 when user has existing invoices', async () => {

        // Arrange
        Invoice.exists.resolves(true);

        // Act
        await deleteUser(req, res);

        // Assert
        expect(Invoice.exists.calledOnceWithExactly({
            customer: testUser._id
        })).to.be.true;
        expect(res.status.calledOnceWithExactly(409)).to.be.true;
        expect(res.json.calledOnceWithExactly({
            message: 'This user has invoices and cannot be deleted'
        })).to.be.true;
        expect(testUser.deleteOne.notCalled).to.be.true;

    });

    // Meso 5 — Handle database failure
    it('should return 500 when database operation fails', async () => {

        // Arrange
        testUser.deleteOne.rejects(new Error('Database error'));

        // Act
        await deleteUser(req, res);

        // Assert
        expect(testUser.deleteOne.calledOnce).to.be.true;
        expect(res.status.calledOnceWithExactly(500)).to.be.true;
        expect(res.json.calledOnceWithExactly({
            message: 'Database error'
        })).to.be.true;

    });

});