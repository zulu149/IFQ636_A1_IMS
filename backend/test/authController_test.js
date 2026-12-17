const chai = require('chai');
const sinon = require('sinon');
const User = require('../models/User');
const { 
    getProfile, 
    updateUserProfile, 
    deleteProfile } = require('../controllers/authController');
const { expect } = chai;
const jwt = require('jsonwebtoken');

//====================================================================================================//
//====================================================================================================//

// --- MACRO 1 --- //
describe('FR-01 - getProfile', function () {

    let req, res, testUser, findByIdStub;       // initialise reuseable variables to reduce repetition in test cases

    // Macro Shell 1.1
    beforeEach(function () {
    testUser = {              // define the user info for testing
        name: 'Test User', 
        email: 'example@email.com', 
        role: 'customer', 
        organization: 'Test Org', 
        address: 'Test Address',
        password: 'hashedPassword'
    };

    req = {                   // define dummy ID for testing
        user: { id: '111' }
    };

    res = {                   // simulate HTTPS response
        status: sinon.stub().returnsThis(),
        json: sinon.spy()
    };

    findByIdStub = sinon.stub(User, 'findById');      // replace the actual 'findByID' method so sinon is used over mongoDB
    });

    // Macro Shell 1.2
    afterEach(() => sinon.restore());       // reset sinon to starting state before each case

    // MESO 1: user  found
    it('should return the user profile', async function () {

        // ARRANGE
        findByIdStub.resolves(testUser);

        // ACT
        await getProfile(req, res);

        // ASSERT
        expect(findByIdStub.calledOnceWithExactly('111')).to.be.true;
        expect(res.status.calledOnceWithExactly(200)).to.be.true;
        expect(res.json.firstCall.args[0]).to.deep.equal({
            name: testUser.name, 
            email: testUser.email, 
            role: testUser.role, 
            organization: testUser.organization, 
            address: testUser.address,
        });
    });
    
    // MESO 2: user not found
    it('should return 404 when the user profile is not found', async function () {

        // ARRANGE
        findByIdStub.resolves(null);

        // ACT
        await getProfile(req, res);

        // ASSERT
        expect(res.status.calledOnceWithExactly(404)).to.be.true;
        expect(res.json.firstCall.args[0]).to.deep.equal({
            message: 'User not found'
        });
    });

    // MESO 3: database failure
    it('should return 500 when the database query fails', async function () {

        // ARRANGE
        findByIdStub.rejects(new Error('Database error'));

        // ACT
        await getProfile(req, res);

        // ASSERT
        expect(res.status.calledOnceWithExactly(500)).to.be.true;
        expect(res.json.firstCall.args[0]).to.deep.equal({
            message: 'Server error',
            error: 'Database error'
        });

    });

});

//====================================================================================================//
//====================================================================================================//

// --- MACRO 2 --- //
describe('FR-02 - updateUserProfile', function () {

    let req, res, testUser, findByIdStub, jwtStub;

    // MACRO Shell 2.1
    beforeEach(function () {
        testUser = {              // define the user info for testing
            id: '111',
            name: 'Test User', 
            email: 'example@email.com', 
            role: 'customer', 
            organization: 'Test Org', 
            address: 'Test Address',
            password: 'hashedPassword',
            save: sinon.stub()
        };

        req = {                   // define dummy ID for testing
            user: { id: '111' },
            body: {
                name: 'Updated User', 
                email: 'Updated@email.com',
            }
        };

        res = {                   // simulate HTTPS response
            status: sinon.stub().returnsThis(),
            json: sinon.spy()
        };

        findByIdStub = sinon.stub(User, 'findById');    // replace the actual 'findByID' method so sinon is used over mongoDB
        
        jwtStub = sinon.stub(jwt, 'sign');
        });

        // MACRO Shell 2.2
        afterEach(function () { sinon.restore();  // reset sinon to starting state before each case
    });

    // MESO shell 1 - Successful profile update
    it('should successfully update the user profile', async function () {

        // ARRANGE
        findByIdStub.resolves(testUser);
        testUser.save.resolves(testUser);
        jwtStub.returns('testToken');

        // ACT
        await updateUserProfile(req, res);

        // ASSERT
        expect(findByIdStub.calledOnceWithExactly('111')).to.be.true;
        expect(testUser.save.calledOnce).to.be.true;
        expect(jwtStub.calledOnce).to.be.true;

        expect(res.json.firstCall.args[0]).to.deep.equal({
            id: testUser.id, 
            name: 'Updated User', 
            email: 'Updated@email.com', 
            role: testUser.role, 
            organization: testUser.organization, 
            address: testUser.address,
            token: 'testToken'
        });
    });

    // MESO 2: user not found
    it('should return 404 when the user profile is not found', async function () {

        // ARRANGE
        findByIdStub.resolves(null);

        // ACT
        await updateUserProfile(req, res);

        // ASSERT - same as MACRO 1 but checking saving & jwt token not being called as well
        expect(res.status.calledOnceWithExactly(404)).to.be.true;
        expect(res.json.firstCall.args[0]).to.deep.equal({
            message: 'User not found'
        });

        expect(testUser.save.notCalled).to.be.true;
        expect(jwtStub.notCalled).to.be.true;
    });


    // MESO 3: database failure
    it('should return 500 when the database query fails', async function () {

        // ARRANGE
        findByIdStub.rejects(new Error('Database error'));

        // ACT
        await updateUserProfile(req, res);

        // ASSERT
        expect(res.status.calledOnceWithExactly(500)).to.be.true;
        expect(res.json.firstCall.args[0]).to.deep.equal({
            message: 'Database error'
        });

        // same as MESO 2 above
        expect(testUser.save.notCalled).to.be.true;
        expect(jwtStub.notCalled).to.be.true;
    });

});

//====================================================================================================//
//====================================================================================================//

describe('FR-04 - deleteProfile', function () {

    let req, res, testUser, findByIdStub;

    // MACRO Shell 2.1
    beforeEach(function () {
        testUser = {              // define the user info for testing
            id: '111', 
            deleteOne: sinon.stub()
        };

        req = {                   // define dummy ID for testing
            user: { id: '111' },
        };

        res = {                   // simulate HTTPS response
            status: sinon.stub().returnsThis(),
            json: sinon.spy()
        };

        findByIdStub = sinon.stub(User, 'findById');    // replace the actual 'findByID' method so sinon is used over mongoDB

        });

        // MACRO Shell 2.2
        afterEach(function () { sinon.restore();  // reset sinon to starting state before each case
    });

    // MESO 1 - Successful profile deletion
    it('should successfully delete the user profile', async function () {

        // ARRANGE
        findByIdStub.resolves(testUser);
        testUser.deleteOne.resolves();

        // ACT
        await deleteProfile(req, res);

        // ASSERT
        expect(findByIdStub.calledOnceWithExactly('111')).to.be.true;
        expect(testUser.deleteOne.calledOnce).to.be.true;

        expect(res.json.firstCall.args[0]).to.deep.equal({
            message: 'Account deleted'
        });
    });

    // MESO 2 - User not found
    it('should return 404 when the user profile is not found', async function () {
        
        // ARRANGE
        findByIdStub.resolves(null);

        // ACT
        await deleteProfile(req, res);

        // ASSERT - same as MACRO 1 but checking saving & jwt token not being called as well
        expect(res.status.calledOnceWithExactly(404)).to.be.true;
        expect(res.json.firstCall.args[0]).to.deep.equal({
            message: 'User not found'
        });

        expect(testUser.deleteOne.notCalled).to.be.true;
    });

    // MESO 3 - Database failure
    it('should return 500 when the datase query fails', async function () {
        
        // ARRANGE
        findByIdStub.rejects(new Error('Database error'));

        // ACT
        await deleteProfile(req, res);

        // ASSERT
        expect(res.status.calledOnceWithExactly(500)).to.be.true;
        expect(res.json.firstCall.args[0]).to.deep.equal({
            message: 'Database error'
        });

        // same as MESO 2 above
        expect(testUser.deleteOne.notCalled).to.be.true;
    });
});