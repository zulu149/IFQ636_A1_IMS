export const STATUS_LABELS = {
  draft: 'Draft',
  issued: 'Issued',
  payment_submitted: 'Payment submitted',
  paid: 'Paid',
  void: 'Void',
};

export const PAYMENT_METHOD_LABELS = {
  bank_transfer: 'Bank transfer',
  card: 'Card',
  paypal: 'PayPal',
  other: 'Other',
};

export const STATUS_STYLES = {
  draft: 'bg-elevated text-muted border border-muted',
  issued: 'bg-elevated text-accent border border-blue-500',
  overdue: 'bg-elevated text-red-600 dark:text-red-400 border border-red-500',
  payment_submitted: 'bg-elevated text-yellow-700 dark:text-yellow-400 border border-yellow-500',
  paid: 'bg-elevated text-green-700 dark:text-green-400 border border-green-500',
  void: 'bg-elevated text-muted border border-border line-through',
};
