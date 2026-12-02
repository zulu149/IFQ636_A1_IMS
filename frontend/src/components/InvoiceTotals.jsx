import { formatCurrency } from '../utils/format';

const InvoiceTotals = ({ subtotal, taxRate, tax, total }) => (
  <dl className="ml-auto max-w-xs text-sm space-y-2 text-foreground">
    <div className="flex justify-between">
      <dt className="text-muted">Subtotal</dt>
      <dd>{formatCurrency(subtotal)}</dd>
    </div>
    <div className="flex justify-between">
      <dt className="text-muted">Tax ({taxRate}%)</dt>
      <dd>{formatCurrency(tax)}</dd>
    </div>
    <div className="flex justify-between border-t border-divider pt-2 font-semibold text-base">
      <dt>Total</dt>
      <dd>{formatCurrency(total)}</dd>
    </div>
  </dl>
);

export default InvoiceTotals;
