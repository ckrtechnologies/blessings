const escCsv = (v) => {
  const s = String(v ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function exportExcel(filename, headers, rows) {
  const lines = [headers.map(escCsv).join(','), ...rows.map((r) => r.map(escCsv).join(','))];
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const escHtml = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function exportPdf(title, headers, rows) {
  const win = window.open('', '_blank', 'width=960,height=720');
  if (!win) return false;
  const ths = headers.map((h) => `<th>${escHtml(h)}</th>`).join('');
  const trs = rows.map((r) => `<tr>${r.map((c) => `<td>${escHtml(c)}</td>`).join('')}</tr>`).join('');
  win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escHtml(title)}</title>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;padding:24px;color:#16263F}
    h1{margin:0 0 4px;font-size:20px}
    p{margin:0 0 16px;font-size:12px;color:#4B5563}
    table{width:100%;border-collapse:collapse;font-size:12px}
    th,td{border:1px solid #D5DBE3;padding:8px 10px;text-align:left}
    th{background:#0F6E6E;color:#fff}
    tr:nth-child(even){background:#F7F8FA}
  </style></head><body>
  <h1>Blessings — ${escHtml(title)}</h1>
  <p>Generated on ${new Date().toLocaleString('en-IN')}</p>
  <table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>
  <script>window.onload=function(){window.print();}</script>
  </body></html>`);
  win.document.close();
  return true;
}

export function exportReceiptPdf(receipt, student = {}) {
  if (!receipt) return false;
  const win = window.open('', '_blank', 'width=800,height=720');
  if (!win) return false;
  const amt = `₹${Number(receipt.amount || 0).toLocaleString('en-IN')}`;
  win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Receipt ${escHtml(receipt.no)}</title>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;padding:32px;color:#0F172A;background:#fff}
    .card{max-width:680px;margin:0 auto;border:1.5px solid #CBD5E1;border-radius:12px;padding:28px}
    .head{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0F6E6E;padding-bottom:16px;margin-bottom:20px}
    .brand h1{margin:0;font-size:20px;color:#0F6E6E}
    .brand p{margin:4px 0 0;font-size:12px;color:#475569}
    .rno{text-align:right}
    .rno b{font-size:16px;display:block}
    .rno span{font-size:12px;color:#475569}
    .grid{display:grid;grid-template-columns:1fr 1fr;gap:12px 24px;margin-bottom:20px;font-size:13px}
    .row{display:flex;justify-content:space-between;border-bottom:1px dashed #E2E8F0;padding:6px 0}
    .row span{color:#64748B}
    .amtBox{background:#F0FDFA;border:1px solid #99F6E4;border-radius:8px;padding:14px 18px;display:flex;justify-content:space-between;align-items:center;margin:18px 0}
    .amtBox span{font-size:13px;font-weight:600;color:#0F6E6E}
    .amtBox b{font-size:22px;color:#0F172A}
    .foot{display:flex;justify-content:space-between;margin-top:32px;font-size:12px;color:#64748B}
  </style></head><body>
  <div class="card">
    <div class="head">
      <div class="brand">
        <h1>Blessings — Center for Special Education</h1>
        <p>251-R, Model Town, Karnal 132001 (Haryana)</p>
      </div>
      <div class="rno">
        <b>FEE RECEIPT</b>
        <span>${escHtml(receipt.no)}</span>
      </div>
    </div>
    <div class="grid">
      <div class="row"><span>Date</span><b>${escHtml(receipt.date || '—')}</b></div>
      <div class="row"><span>Admission No.</span><b>${escHtml(student.adm || '—')}</b></div>
      <div class="row"><span>Student Name</span><b>${escHtml(student.name || '—')}</b></div>
      <div class="row"><span>Parent Name</span><b>${escHtml(student.parent || '—')}</b></div>
      <div class="row"><span>Payment Mode</span><b>${escHtml(receipt.mode || '—')}</b></div>
      <div class="row"><span>Ref / UTR</span><b>${escHtml(receipt.ref || '—')}</b></div>
    </div>
    <div class="amtBox">
      <span>Amount Received</span>
      <b>${escHtml(amt)}</b>
    </div>
    <div class="foot">
      <span>Recorded by: ${escHtml(receipt.enteredBy || 'Super Admin')}</span>
      <span>Authorised Signatory · Blessings</span>
    </div>
  </div>
  <script>window.onload=function(){window.print();}</script>
  </body></html>`);
  win.document.close();
  return true;
}
