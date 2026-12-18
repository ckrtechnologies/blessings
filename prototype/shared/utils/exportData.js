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
