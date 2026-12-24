import { useMemo, useState } from 'react';
import { IconChevronLeft, IconChevronRight, IconCircleCheck, IconInfoCircle, IconQrcode } from '@tabler/icons-react';
import { Badge, Button, Chip, Input, SectionTitle, StateView, ListRow } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useMockQuery from '@shared/hooks/useMockQuery';
import { formatINR, formatDate, monthLabel } from '@shared/utils/format';
import useGo from '../../../hooks/useGo';
import useChild from '../../../hooks/useChild';
import s from '../fees.module.css';
import c from '../../../components/Card/screen.module.css';

export const meta = { id: 'P-05', title: 'Fees & Dues', path: 'fees', section: 'Fees', header: 'root', tabBar: true, tab: 'fees', states: ['default', 'loading', 'empty', 'error'] };

export default function P05Fees() {
  const go = useGo();
  const b = useChild();
  const [period, setPeriod] = useState('all'); // all | month | year | custom
  const [selMonth, setSelMonth] = useState(() => b.todayIso.slice(0, 7));
  const [selYear, setSelYear] = useState(() => Number(b.todayIso.slice(0, 4)));
  const [fromDate, setFromDate] = useState(() => `${b.todayIso.slice(0, 7)}-01`);
  const [toDate, setToDate] = useState(() => b.todayIso);

  const q = useMockQuery(() => b, [b.child.id, b.totalDue, b.receipts.length, b.qr.length]);

  const shiftMonth = (delta) => {
    const [y, m] = selMonth.split('-').map(Number);
    const dt = new Date(y, m - 1 + delta, 1);
    setSelMonth(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`);
  };

  const matchMonthOrDate = (monthStr, dateStr) => {
    if (period === 'all') return true;
    if (period === 'month') return (monthStr || '').startsWith(selMonth) || (dateStr || '').startsWith(selMonth);
    if (period === 'year') return (monthStr || '').startsWith(String(selYear)) || (dateStr || '').startsWith(String(selYear));
    if (period === 'custom') {
      const target = dateStr || (monthStr ? `${monthStr}-01` : '');
      if (!target) return true;
      if (fromDate && target < fromDate) return false;
      if (toDate && target > toDate) return false;
      return true;
    }
    return true;
  };

  const filteredDues = useMemo(() => (b.dues || []).filter((x) => matchMonthOrDate(x.month, x.due)), [b.dues, period, selMonth, selYear, fromDate, toDate]);
  const filteredQr = useMemo(() => (b.qr || []).filter((x) => matchMonthOrDate(x.month, x.date || x.paidOn)), [b.qr, period, selMonth, selYear, fromDate, toDate]);
  const filteredReceipts = useMemo(() => (b.receipts || []).filter((r) => matchMonthOrDate(r.month, r.date)), [b.receipts, period, selMonth, selYear, fromDate, toDate]);
  const filteredTotalDue = filteredDues.reduce((sum, d) => sum + d.amount, 0);

  const pay = q.status === 'ready' && b.totalDue > 0
    ? <div className={s.ctaRow}><Button variant="outline" onClick={() => go('pay-qr')}><IconQrcode size={20} />Pay by QR</Button><Button onClick={() => go('pay')}>Pay online</Button></div>
    : null;

  return (
    <MobileScreen cta={pay}>
      <div className={c.chips}>
        {[
          { id: 'all', label: 'All' },
          { id: 'month', label: 'Month' },
          { id: 'year', label: 'Year' },
          { id: 'custom', label: 'Custom' },
        ].map((p) => (
          <Chip key={p.id} active={period === p.id} onClick={() => setPeriod(p.id)}>{p.label}</Chip>
        ))}
      </div>

      {period === 'month' && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px 10px' }}>
          <button type="button" onClick={() => shiftMonth(-1)} aria-label="Previous month" style={{ border: '1px solid #E2E8F0', background: '#FFF', borderRadius: 8, width: 32, height: 32, display: 'grid', placeItems: 'center', cursor: 'pointer' }}><IconChevronLeft size={18} /></button>
          <b style={{ fontSize: 14 }}>{monthLabel(selMonth)}</b>
          <button type="button" onClick={() => shiftMonth(1)} aria-label="Next month" style={{ border: '1px solid #E2E8F0', background: '#FFF', borderRadius: 8, width: 32, height: 32, display: 'grid', placeItems: 'center', cursor: 'pointer' }}><IconChevronRight size={18} /></button>
        </div>
      )}

      {period === 'year' && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px 10px' }}>
          <button type="button" onClick={() => setSelYear((y) => y - 1)} aria-label="Previous year" style={{ border: '1px solid #E2E8F0', background: '#FFF', borderRadius: 8, width: 32, height: 32, display: 'grid', placeItems: 'center', cursor: 'pointer' }}><IconChevronLeft size={18} /></button>
          <b style={{ fontSize: 14 }}>Year {selYear}</b>
          <button type="button" onClick={() => setSelYear((y) => y + 1)} aria-label="Next year" style={{ border: '1px solid #E2E8F0', background: '#FFF', borderRadius: 8, width: 32, height: 32, display: 'grid', placeItems: 'center', cursor: 'pointer' }}><IconChevronRight size={18} /></button>
        </div>
      )}

      {period === 'custom' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, padding: '0 16px 10px' }}>
          <Input label="From" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          <Input label="To" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
        </div>
      )}

      <StateView q={q} empty="No dues right now" emptyText="Your fee for this month is fully paid." emptyAction="View receipts" onEmptyAction={() => go('receipts')}>{(d) => (
        <>
          <div className={c.hero}>
            <span className={c.heroLabel}>{period === 'all' ? 'Total due' : 'Due in selected period'}</span>
            <span className={c.heroValue}>{formatINR(filteredTotalDue)}</span>
            <span className={c.heroSub}>Plan: {d.child.hours} hrs/day · {formatINR(d.child.fee)}/month{d.child.discount ? ` · discount ${formatINR(d.child.discount)}` : ''}</span>
          </div>

          <SectionTitle>Pending ({filteredDues.length})</SectionTitle>
          {filteredDues.length === 0 && <ListRow icon={IconCircleCheck} tone="success" title="Nothing pending" subtitle={period === 'all' ? 'Next fee will be raised on the 1st of next month' : 'No pending dues in this period'} />}
          {filteredDues.map((x) => (
            <div key={x.id} className={s.dueRow}>
              <div className={s.dueBody}>
                <div className={s.dueT}>{monthLabel(x.month)} · {x.title}</div>
                <div className={s.dueS}>{x.hours} hrs/day plan · due {formatDate(x.due)}</div>
              </div>
              <div className={s.dueR}><span className={s.amt}>{formatINR(x.amount)}</span><Badge>{x.status}</Badge></div>
            </div>
          ))}

          <SectionTitle action="All" onAction={() => go('qr-payments')}>QR payments ({filteredQr.length})</SectionTitle>
          {filteredQr.length === 0 && <ListRow icon={IconQrcode} title="No QR submissions" subtitle="UPI QR payment proofs appear here." />}
          {filteredQr.slice(0, 4).map((x) => (
            <ListRow key={x.id} icon={IconQrcode} tone={x.status === 'Verified' ? 'success' : x.status === 'Rejected' ? 'error' : 'accent'} title={`${monthLabel(x.month)} · UTR ${x.utr}`} subtitle={`${x.date ? formatDate(x.date) : x.uploaded} · ${x.app}`} meta={<Badge>{x.status}</Badge>} onClick={() => go('qr-payments')} />
          ))}

          <SectionTitle action="All receipts" onAction={() => go('receipts')}>Paid ({filteredReceipts.length})</SectionTitle>
          {filteredReceipts.length === 0 && <ListRow icon={IconCircleCheck} title="No receipts in this period" subtitle="Paid fee receipts appear here." />}
          {filteredReceipts.slice(0, 6).map((r) => (
            <ListRow key={r.no} icon={IconCircleCheck} tone="success" title={`${monthLabel(r.month)} fee`} subtitle={`${r.no} · Paid ${formatDate(r.date)} · ${r.mode}`} right={formatINR(r.amount)} onClick={() => go(`receipt/${encodeURIComponent(r.no)}`)} />
          ))}

          <div className={c.note}><IconInfoCircle size={20} />Fees are raised on the 1st of every month. Online payments settle directly to the centre's bank account. QR payments count once the centre verifies your upload.</div>
        </>
      )}</StateView>
    </MobileScreen>
  );
}
