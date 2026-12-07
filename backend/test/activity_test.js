const chai = require('chai');
const sinon = require('sinon');
const ActivityLog = require('../models/ActivityLog');
const Invoice = require('../models/Invoice');
const User = require('../models/User');
const ActivityLogger = require('../services/ActivityLogger');
const invoiceEvents = require('../services/invoiceEvents');
const { getActivity } = require('../controllers/activityController');
const { createInvoice } = require('../controllers/invoiceController');
const { expect } = chai;

const event = {
    action: 'created',
    user: { _id: 'user1', name: 'Bill Owen' },
    invoice: { _id: 'invoice1', invoiceNumber: 'INV-0001' },
};

describe('getActivity', () => {
    afterEach(() => sinon.restore());

    it('should return the activity list', async () => {
        const rows = [{ userName: 'Bill Owen', action: 'created', invoiceNumber: 'INV-0001' }];
        sinon.stub(ActivityLog, 'find').returns({ sort: sinon.stub().resolves(rows) });
        const res = { status: sinon.stub().returnsThis(), json: sinon.spy() };

        await getActivity({}, res);

        expect(res.json.calledWith(rows)).to.be.true;
    });

    it('should return 500 if an error occurs', async () => {
        sinon.stub(ActivityLog, 'find').throws(new Error('DB Error'));
        const res = { status: sinon.stub().returnsThis(), json: sinon.spy() };

        await getActivity({}, res);

        expect(res.status.calledWith(500)).to.be.true;
        expect(res.json.calledWith({ message: 'DB Error' })).to.be.true;
    });
});

describe('ActivityLogger', () => {
    afterEach(() => sinon.restore());

    it('should write a log row for an event', async () => {
        const createStub = sinon.stub(ActivityLog, 'create').resolves({});

        await new ActivityLogger().update(event);

        expect(createStub.calledOnceWith({
            user: 'user1',
            userName: 'Bill Owen',
            action: 'created',
            invoice: 'invoice1',
            invoiceNumber: 'INV-0001',
        })).to.be.true;
    });

    it('should not throw if the write fails', async () => {
        sinon.stub(ActivityLog, 'create').rejects(new Error('DB Error'));
        const errorStub = sinon.stub(console, 'error');

        await new ActivityLogger().update(event);

        expect(errorStub.calledOnce).to.be.true;
    });
});

describe('invoiceEvents', () => {
    it('should notify a subscribed observer', async () => {
        const observer = { update: sinon.spy() };
        invoiceEvents.subscribe(observer);

        await invoiceEvents.notify(event);

        expect(observer.update.calledOnceWith(event)).to.be.true;
    });
});

describe('createInvoice', () => {
    afterEach(() => sinon.restore());

    it('should still return 201 if the activity log write fails', async () => {
        const invoice = { _id: 'invoice1', invoiceNumber: 'INV-0001', populate: sinon.stub().resolves() };
        sinon.stub(User, 'findOne').resolves({ _id: 'customer1' });
        sinon.stub(Invoice, 'create').resolves(invoice);
        const createStub = sinon.stub(ActivityLog, 'create').rejects(new Error('DB Error'));
        sinon.stub(console, 'error');
        invoiceEvents.subscribe(new ActivityLogger());
        const req = { user: { _id: 'user1', name: 'Bill Owen' }, body: { customer: 'customer1' } };
        const res = { status: sinon.stub().returnsThis(), json: sinon.spy() };

        await createInvoice(req, res);

        expect(createStub.calledOnce).to.be.true;
        expect(res.status.calledWith(201)).to.be.true;
        expect(res.json.calledWith(invoice)).to.be.true;
    });
});
