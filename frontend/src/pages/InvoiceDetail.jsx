import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import axiosInstance from '../axiosConfig';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import InvoiceTotals from '../components/InvoiceTotals';
import PaymentDetails from '../components/PaymentDetails';
import PaymentForm from '../components/PaymentForm';
import PaymentReview from '../components/PaymentReview';
import Spinner from '../components/Spinner';
import StatusBadge from '../components/StatusBadge';
import { formatCurrency, formatDate } from '../utils/format';
import { Button } from 'flowbite-react';

const ACTIONS = {
  issue: {
    title: 'Issue this invoice?',
    message: 'The customer will be able to see it and it can no longer be edited.',
    confirmLabel: 'Issue invoice',
    status: 'issued',
    success: 'Invoice issued to the customer.',
  },
  void: {
    title: 'Void this invoice?',
    message: 'The invoice will be cancelled and can no longer be paid. This cannot be undone.',
    confirmLabel: 'Void invoice',
    danger: true,
    status: 'void',
    success: 'Invoice voided.',
  },
  delete: {
    title: 'Delete this draft?',
    message: 'The draft will be permanently deleted.',
    confirmLabel: 'Delete draft',
    danger: true,
  },
};

const InvoiceDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const navigate = useNavigate();
  const location = useLocation();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [message, setMessage] = useState(location.state?.message || '');
  const [actionError, setActionError] = useState('');
  const [pendingAction, setPendingAction] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const fetchInvoice = async () => {
      setLoading(true);
      setLoadError('');
      try {
        const response = await axiosInstance.get(`/api/invoices/${id}`);
        setInvoice(response.data);
      } catch (error) {
        if (error.response?.status === 404) setNotFound(true);
        else setLoadError('Failed to load the invoice.');
      } finally {
        setLoading(false);
      }
    };
    fetchInvoice();
  }, [id, reloadKey]);

  const runAction = async () => {
    const action = ACTIONS[pendingAction];
    setBusy(true);
    setActionError('');
    setMessage('');
    try {
      if (pendingAction === 'delete') {
        await axiosInstance.delete(`/api/invoices/${id}`);
        navigate('/invoices', { state: { message: `${invoice.invoiceNumber} deleted.` } });
        return;
      }
      const response = await axiosInstance.patch(`/api/invoices/${id}/status`, { status: action.status });
      setInvoice(response.data);
      setMessage(action.success);
    } catch (error) {
      setActionError(error.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
      setPendingAction(null);
    }
  };

  const handlePaymentUpdate = (updated, successMessage) => {
    setInvoice(updated);
    setActionError('');
    setMessage(successMessage);
  };

  const renderPaymentSection = () => {
    const { status, payment } = invoice;

    if (status === 'payment_submitted') {
      return isAdmin ? (
        <PaymentReview invoice={invoice} onReviewed={handlePaymentUpdate} />
      ) : (
        <section className="bg-surface rounded-lg p-6 border border-border border-l-4 border-l-yellow-400">
          <h2 className="text-lg font-bold mb-1">Payment submitted</h2>
          <p className="text-sm text-muted mb-4">Your payment is awaiting confirmation.</p>
          <PaymentDetails payment={payment} />
        </section>
      );
    }

    if (status === 'paid' && payment) {
      return (
        <section className="bg-surface rounded-lg p-6 border border-border border-l-4 border-l-green-500">
          <h2 className="text-lg font-bold mb-4">Payment received</h2>
          <PaymentDetails payment={payment} />
        </section>
      );
    }

    if (status === 'issued') {
      const rejection = payment?.rejectionReason && (
        <Alert>
          {isAdmin ? 'The last payment was rejected: ' : 'Your last payment was rejected: '}
          {payment.rejectionReason}
        </Alert>
      );
      if (isAdmin) return rejection || null;
      return (
        <>
          {rejection}
          <PaymentForm
            invoice={invoice}
            onSubmitted={(updated) =>
              handlePaymentUpdate(updated, 'Payment submitted. The invoice will be marked as paid once it is confirmed.')
            }
          />
        </>
      );
    }

    return null;
  };

  if (loading) return <Spinner label="Loading invoice..." />;

  if (notFound) {
    return (
      <div className="max-w-4xl mx-auto p-6 text-foreground">
        <EmptyState
          title="Invoice not found"
          message="It may have been deleted, or you don't have access to it."
          action={<Link to="/invoices" className="text-accent hover:underline">Back to invoices</Link>}
        />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="max-w-4xl mx-auto p-6 text-foreground">
        <Alert>
          {loadError}{' '}
          <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="underline font-semibold">
            Try again
          </button>
        </Alert>
      </div>
    );
  }

  const action = ACTIONS[pendingAction];

  return (
    <div className="max-w-4xl mx-auto p-6 text-foreground">
      <Link to="/invoices" className="text-accent hover:underline text-sm">← Back to invoices</Link>

      <div className="flex flex-wrap items-center justify-between gap-4 mt-2 mb-4">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold">{invoice.invoiceNumber}</h1>
          <StatusBadge status={invoice.status} overdue={invoice.isOverdue} />
        </div>
        {isAdmin && (
          <div className="flex flex-wrap gap-2">
            {invoice.status === 'draft' && (
              <>

                <Button as={Link} to={`/invoices/${id}/edit`} outline>
                  Edit
                </Button>

                <Button
                    type="button"
                    color="red"
                    outline
                    onClick={() => setPendingAction('delete')}
                >
                    Delete
                </Button>

                <Button
                    type="button"
                    onClick={() => setPendingAction('issue')}
                >
                    Issue
                </Button>

              </>
            )}
            {invoice.status === 'issued' && (
              <Button
                  type="button"
                  color="red"
                  outline
                  onClick={() => setPendingAction('void')}
              >
                  Void
              </Button>
            )}
          </div>
        )}
      </div>

      {message && <Alert type="success">{message}</Alert>}
      {actionError && <Alert>{actionError}</Alert>}

      <div className="bg-surface rounded-lg border border-border p-6">
        <div className="grid sm:grid-cols-3 gap-4 mb-6 text-sm">
          <div>
            <p className="text-muted">Billed to</p>
            <p className="font-medium">{invoice.customer?.name || '—'}</p>
            <p className="text-muted">{invoice.customer?.email}</p>
          </div>
          <div>
            <p className="text-muted">Issued</p>
            <p className="font-medium">{invoice.issueDate ? formatDate(invoice.issueDate) : 'Not issued yet'}</p>
          </div>
          <div>
            <p className="text-muted">Due</p>
            <p className={`font-medium ${invoice.isOverdue ? 'text-red-600 dark:text-red-400' : ''}`}>{formatDate(invoice.dueDate)}</p>
          </div>
        </div>

        <div className="overflow-x-auto mb-4">
          <table className="w-full text-sm">
            <thead className="text-muted border-b border-divider">
              <tr>
                <th className="text-left py-2">Description</th>
                <th className="text-right py-2">Qty</th>
                <th className="text-right py-2">Unit price</th>
                <th className="text-right py-2">Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item, index) => (
                <tr key={index} className="border-b border-divider">
                  <td className="py-2">{item.description}</td>
                  <td className="py-2 text-right">{item.quantity}</td>
                  <td className="py-2 text-right">{formatCurrency(item.unitPrice)}</td>
                  <td className="py-2 text-right">{formatCurrency(item.quantity * item.unitPrice)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <InvoiceTotals subtotal={invoice.subtotal} taxRate={invoice.taxRate} tax={invoice.tax} total={invoice.total} />

        {invoice.notes && (
          <div className="mt-6 text-sm">
            <p className="text-muted">Notes</p>
            <p className="whitespace-pre-line">{invoice.notes}</p>
          </div>
        )}
      </div>

      <div className="mt-6">{renderPaymentSection()}</div>

      <ConfirmDialog
        open={Boolean(action)}
        title={action?.title}
        message={action?.message}
        confirmLabel={action?.confirmLabel}
        danger={action?.danger}
        busy={busy}
        onConfirm={runAction}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
};

export default InvoiceDetail;
