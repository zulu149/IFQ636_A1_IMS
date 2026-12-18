const { expect } = require('chai');
const sinon = require('sinon');
const Invoice = require('../models/Invoice');
const invoiceEvents = require('../services/invoiceEvents');
const { submitPayment, reviewPayment } = require('../controllers/invoiceController');

//=======================================================================================//
//                              submitPayment                                               //
//=======================================================================================//

describe('submitPayment()', () => {

    let testInvoice, req, res;

    beforeEach(() => {

        testInvoice = {
            _id: 'invoice1',
            customer: {
                _id: 'customer1'
            },
            status: 'issued',
            total: 500,
            save: sinon.stub().resolves(),
            populate: sinon.stub().resolves()
        };

        req = {
            params: {
                id: 'invoice1'
            },
            user: {
                _id: 'customer1',
                role: 'customer'
            },
            body: {
                method: 'bank_transfer',
                reference: 'PAY001',
                paidOn: '2026-12-18'
            }
        };

        res = {
            status: sinon.stub().returnsThis(),
            json: sinon.spy()
        };

        sinon.stub(Invoice, 'findById').resolves(testInvoice);
        sinon.stub(invoiceEvents, 'notify').resolves();

    });

    afterEach(() => {
        sinon.restore();
    });

    // Meso 1 — Successfully submit payment
    it('should successfully submit payment', async () => {


        // Act
        await submitPayment(req, res);

        // Assert
        expect(Invoice.findById.calledOnceWithExactly(req.params.id)).to.be.true;

        expect(testInvoice.status).to.equal('payment_submitted');
        expect(testInvoice.payment.amount).to.equal(testInvoice.total);
        expect(testInvoice.payment.method).to.equal(req.body.method);
        expect(testInvoice.payment.reference).to.equal(req.body.reference);
        expect(testInvoice.payment.paidOn).to.equal(req.body.paidOn);
        expect(testInvoice.payment.submittedAt).to.be.instanceOf(Date);

        expect(testInvoice.save.calledOnce).to.be.true;
        expect(testInvoice.populate.calledOnceWithExactly(
            'customer', 'name email'
        )).to.be.true;

        expect(invoiceEvents.notify.calledOnceWithExactly({
            action: 'payment_submitted',
            user: req.user,
            invoice: testInvoice
        })).to.be.true;

        expect(res.json.calledOnceWithExactly(testInvoice)).to.be.true;

    });

    // Meso 2 — Handle invoice not found
    it('should return 404 when invoice is not found', async () => {

        // Arrange
        Invoice.findById.resolves(null);

        // Act
        await submitPayment(req, res);

        // Assert
        expect(res.status.calledOnceWithExactly(404)).to.be.true;
        expect(res.json.calledOnceWithExactly({
            message: 'Invoice not found'
        })).to.be.true;

        expect(testInvoice.save.notCalled).to.be.true;
        expect(invoiceEvents.notify.notCalled).to.be.true;

    });


    // Meso 3 — Prevent duplicate payment submission
    it('should return 409 when payment is already awaiting review', async () => {

        // Arrange
        testInvoice.status = 'payment_submitted';

        // Act
        await submitPayment(req, res);

        // Assert
        expect(res.status.calledOnceWithExactly(409)).to.be.true;
        expect(res.json.calledOnceWithExactly({
            message: 'A payment for this invoice is already awaiting review'
        })).to.be.true;

        expect(testInvoice.status).to.equal('payment_submitted');
        expect(testInvoice.save.notCalled).to.be.true;
        expect(invoiceEvents.notify.notCalled).to.be.true;

    });

    // Meso 4 — Handle database failure
    it('should return 500 when database operation fails', async () => {

        // Arrange
        testInvoice.save.rejects(new Error('Database error'));

        // Act
        await submitPayment(req, res);

        // Assert
        expect(testInvoice.save.calledOnce).to.be.true;
        expect(res.status.calledOnceWithExactly(500)).to.be.true;
        expect(res.json.calledOnceWithExactly({
            message: 'Database error'
        })).to.be.true;

        expect(testInvoice.populate.notCalled).to.be.true;
        expect(invoiceEvents.notify.notCalled).to.be.true;

    });

});

//=======================================================================================//
//                              reviewPayment                                            //
//=======================================================================================//

describe('reviewPayment()', () => {

    let testInvoice, req, res;

    beforeEach(() => {

        testInvoice = {
            _id: 'invoice1',
            customer: {
                _id: 'customer1'
            },
            status: 'payment_submitted',
            payment: {
                amount: 500,
                method: 'bank_transfer',
                reference: 'PAY001',
                paidOn: '2026-12-18',
                submittedAt: new Date()
            },
            save: sinon.stub().resolves(),
            populate: sinon.stub().resolves()
        };

        req = {
            params: {
                id: 'invoice1'
            },
            user: {
                _id: 'admin1',
                role: 'admin'
            },
            body: {
                decision: 'confirm'
            }
        };

        res = {
            status: sinon.stub().returnsThis(),
            json: sinon.spy()
        };

        sinon.stub(Invoice, 'findById').resolves(testInvoice);
        sinon.stub(invoiceEvents, 'notify').resolves();

    });

    afterEach(() => {
        sinon.restore();
    });

    // Meso 1 — Successfully confirm payment
    it('should successfully confirm payment', async () => {

        // Arrange
        testInvoice.payment.rejectionReason = 'Previous payment rejected';

        // Act
        await reviewPayment(req, res);

        // Assert
        expect(Invoice.findById.calledOnceWithExactly(req.params.id)).to.be.true;

        expect(testInvoice.status).to.equal('paid');
        expect(testInvoice.payment.reviewedAt).to.be.instanceOf(Date);
        expect(testInvoice.payment.rejectionReason).to.be.undefined;

        expect(testInvoice.save.calledOnce).to.be.true;
        expect(testInvoice.populate.calledOnceWithExactly(
            'customer', 'name email'
        )).to.be.true;

        expect(invoiceEvents.notify.calledOnceWithExactly({
            action: 'payment_confirmed',
            user: req.user,
            invoice: testInvoice
        })).to.be.true;

        expect(res.json.calledOnceWithExactly(testInvoice)).to.be.true;

    });

    // Meso 2 — Successfully reject payment
    it('should successfully reject payment', async () => {

        // Arrange
        req.body.decision = 'reject';
        req.body.reason = '  Payment reference is incorrect  ';

        // Act
        await reviewPayment(req, res);

        // Assert
        expect(testInvoice.status).to.equal('issued');
        expect(testInvoice.payment.reviewedAt).to.be.instanceOf(Date);
        expect(testInvoice.payment.rejectionReason).to.equal(
            'Payment reference is incorrect'
        );

        expect(testInvoice.save.calledOnce).to.be.true;
        expect(testInvoice.populate.calledOnceWithExactly(
            'customer', 'name email'
        )).to.be.true;

        expect(invoiceEvents.notify.calledOnceWithExactly({
            action: 'payment_rejected',
            user: req.user,
            invoice: testInvoice
        })).to.be.true;

        expect(res.json.calledOnceWithExactly(testInvoice)).to.be.true;

    });

    // Meso 3 — Handle invoice not found
    it('should return 404 when invoice is not found', async () => {

        // Arrange
        Invoice.findById.resolves(null);

        // Act
        await reviewPayment(req, res);

        // Assert
        expect(res.status.calledOnceWithExactly(404)).to.be.true;
        expect(res.json.calledOnceWithExactly({
            message: 'Invoice not found'
        })).to.be.true;

        expect(testInvoice.save.notCalled).to.be.true;
        expect(invoiceEvents.notify.notCalled).to.be.true;

    });


    // Meso 4 — Handle database failure
    it('should return 500 when database operation fails', async () => {

        // Arrange
        testInvoice.save.rejects(new Error('Database error'));

        // Act
        await reviewPayment(req, res);

        // Assert
        expect(testInvoice.save.calledOnce).to.be.true;
        expect(res.status.calledOnceWithExactly(500)).to.be.true;
        expect(res.json.calledOnceWithExactly({
            message: 'Database error'
        })).to.be.true;

        expect(testInvoice.populate.notCalled).to.be.true;
        expect(invoiceEvents.notify.notCalled).to.be.true;

    });

});