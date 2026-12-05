export const formatCurrency = (amount, currency = 'INR') => {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return '₹0';
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
};

export const formatCompactNumber = (num) => {
  if (!num) return '0';
  return new Intl.NumberFormat('en-IN').format(num);
};
