import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

// Renders a real UPI QR (upi://pay…) as inline SVG. Used by the parent app (pay) and super admin settings (preview).
export default function UpiQr({ vpa, name, amount, note, className }) {
  const [svg, setSvg] = useState('');
  useEffect(() => {
    const q = new URLSearchParams({ pa: vpa, pn: name, cu: 'INR', ...(amount ? { am: String(amount) } : {}), ...(note ? { tn: note } : {}) });
    QRCode.toString(`upi://pay?${q.toString()}`, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' }).then(setSvg).catch(() => setSvg(''));
  }, [vpa, name, amount, note]);
  return <div className={className} role="img" aria-label={`UPI QR code for ${vpa}`} dangerouslySetInnerHTML={{ __html: svg }} />;
}
