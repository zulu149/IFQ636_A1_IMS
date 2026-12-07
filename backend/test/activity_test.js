const chai = require('chai');
const sinon = require('sinon');
const ActivityLog = require('../models/ActivityLog');
const ActivityLogger = require('../services/ActivityLogger');
const invoiceEvents = require('../services/invoiceEvents');
const { getActivity } = require('../controllers/activityController');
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
