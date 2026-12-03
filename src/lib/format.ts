export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function calcDiscountPercent(priceInr: number, originalPriceInr: number): number {
  if (!originalPriceInr || originalPriceInr <= priceInr) return 0;
  return Math.round(((originalPriceInr - priceInr) / originalPriceInr) * 100);
}

export function formatDateShort(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}
