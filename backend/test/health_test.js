const os = require('os');
const chai = require('chai');
const sinon = require('sinon');
const mongoose = require('mongoose');
const instanceInfo = require('../services/instanceInfo');
const { getHealth } = require('../controllers/healthController');
const { expect } = chai;

const ec2 = { instanceId: 'i-0abc1234def567890', availabilityZone: 'ap-southeast-2a', host: 'ip-172-31-5-10' };

const mockResponse = () => ({
    set: sinon.stub().returnsThis(),
    status: sinon.stub().returnsThis(),
    json: sinon.spy(),
});

describe('getHealth', () => {
    afterEach(() => sinon.restore());

    it('should return 200 and the instance details when the database is connected', async () => {
        sinon.stub(mongoose, 'connection').get(() => ({ readyState: 1 }));
        sinon.stub(instanceInfo, 'get').resolves(ec2);
        const res = mockResponse();

        await getHealth({}, res);

        expect(res.status.calledWith(200)).to.be.true;
        expect(res.json.calledWith({ status: 'ok', ...ec2, database: 'connected' })).to.be.true;
    });

    it('should return 503 when the database is not connected', async () => {
        sinon.stub(mongoose, 'connection').get(() => ({ readyState: 0 }));
        sinon.stub(instanceInfo, 'get').resolves(ec2);
        const res = mockResponse();

        await getHealth({}, res);

        expect(res.status.calledWith(503)).to.be.true;
        expect(res.json.calledWith({ status: 'unavailable', ...ec2, database: 'disconnected' })).to.be.true;
    });

    it('should tell browsers not to cache the answer', async () => {
        sinon.stub(instanceInfo, 'get').resolves(ec2);
        const res = mockResponse();

        await getHealth({}, res);

        expect(res.set.calledWith('Cache-Control', 'no-store')).to.be.true;
    });
});

describe('instanceInfo.lookup', () => {
    afterEach(() => sinon.restore());

    it('should read the instance id and availability zone from EC2 metadata', async () => {
        const fetchStub = sinon.stub(global, 'fetch');
        fetchStub.onCall(0).resolves(new Response('token-123'));
        fetchStub.onCall(1).resolves(new Response(ec2.instanceId));
        fetchStub.onCall(2).resolves(new Response(ec2.availabilityZone));

        const info = await instanceInfo.lookup();

        expect(info).to.deep.equal({ instanceId: ec2.instanceId, availabilityZone: ec2.availabilityZone, host: os.hostname() });
        expect(fetchStub.firstCall.args[1].method).to.equal('PUT');
        expect(fetchStub.secondCall.args[1].headers).to.deep.equal({ 'X-aws-ec2-metadata-token': 'token-123' });
    });

    it('should fall back to the hostname when not running on EC2', async () => {
        sinon.stub(global, 'fetch').rejects(new Error('The operation was aborted due to timeout'));

        const info = await instanceInfo.lookup();

        expect(info).to.deep.equal({ instanceId: null, availabilityZone: null, host: os.hostname() });
    });

    it('should fall back to the hostname when metadata refuses the request', async () => {
        sinon.stub(global, 'fetch').resolves(new Response('Forbidden', { status: 403 }));

        const info = await instanceInfo.lookup();

        expect(info).to.deep.equal({ instanceId: null, availabilityZone: null, host: os.hostname() });
    });
});
