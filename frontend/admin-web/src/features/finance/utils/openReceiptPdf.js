export async function openReceiptPdf(accessToken, receiptId, receiptNo, toast) {
  if (!receiptId) return;
  try {
    const base = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1';
    const res = await fetch(`${base}/receipts/${receiptId}/pdf`, {
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
    });
    if (!res.ok) throw new Error('Unable to load receipt');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener');
  } catch {
    toast?.error(`Unable to open receipt ${receiptNo || ''}`);
  }
}
