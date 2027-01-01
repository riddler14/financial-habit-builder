export const formatCurrency = (amount, currency = 'USD') =>
  new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency,
  }).format(Number(amount) || 0);
