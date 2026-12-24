import { IconCircleCheck, IconInfoCircle, IconQrcode } from '@tabler/icons-react';
import { Badge, Button, SectionTitle, StateView, ListRow } from '@shared/ui';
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
  const q = useMockQuery(() => b, [b.child.id, b.totalDue, b.receipts.length, b.qr.length]);
  const pay = q.status === 'ready' && b.totalDue > 0 ? <div className={s.ctaRow}><Button variant="outline" onClick={() => go('pay-qr')}><IconQrcode size={20} />Pay by QR</Button><Button onClick={() => go('pay')}>Pay online</Button></div> : null;
  return (
    <MobileScreen cta={pay}>
      <StateView q={q} empty="No dues right now" emptyText="Your fee for this month is fully paid." emptyAction="View receipts" onEmptyAction={() => go('receipts')}>{(d) => (
        <>
          <div className={c.hero}>
            <span className={c.heroLabel}>Total due</span>
            <span className={c.heroValue}>{formatINR(d.totalDue)}</span>
            <span className={c.heroSub}>Plan: {d.child.hours} hrs/day · {formatINR(d.child.fee)}/month{d.child.discount ? ` · discount ${formatINR(d.child.discount)}` : ''}</span>
          </div>
          <SectionTitle>Pending</SectionTitle>
          {d.dues.length === 0 && <ListRow icon={IconCircleCheck} tone="success" title="Nothing pending" subtitle="Next fee will be raised on the 1st of next month" />}
          {d.dues.map((x) => (
            <div key={x.id} className={s.dueRow}>
              <div className={s.dueBody}>
                <div className={s.dueT}>{monthLabel(x.month)} · {x.title}</div>
                <div className={s.dueS}>{x.hours} hrs/day plan · due {formatDate(x.due)}</div>
              </div>
              <div className={s.dueR}><span className={s.amt}>{formatINR(x.amount)}</span><Badge>{x.status}</Badge></div>
            </div>
          ))}
          <SectionTitle action="All" onAction={() => go('qr-payments')}>QR payments</SectionTitle>
          {d.qr.slice(0, 2).map((x) => <ListRow key={x.id} icon={IconQrcode} tone={x.status === 'Verified' ? 'success' : x.status === 'Rejected' ? 'error' : 'accent'} title={`${monthLabel(x.month)} · UTR ${x.utr}`} subtitle={`Uploaded ${x.uploaded} · ${x.app}`} meta={<Badge>{x.status === 'Pending' ? 'Pending' : x.status}</Badge>} onClick={() => go('qr-payments')} />)}
          <SectionTitle action="All receipts" onAction={() => go('receipts')}>Paid</SectionTitle>
          {d.receipts.slice(0, 4).map((r) => (
            <ListRow key={r.no} icon={IconCircleCheck} tone="success" title={`${monthLabel(r.month)} fee`} subtitle={`Paid ${formatDate(r.date)} · ${r.mode}`} right={formatINR(r.amount)} onClick={() => go(`receipt/${encodeURIComponent(r.no)}`)} />
          ))}
          <div className={c.note}><IconInfoCircle size={20} />Fees are raised on the 1st of every month and are due by the 10th. Online payments settle directly to the centre's bank account. QR payments count once the centre verifies your upload. Cash paid at the centre shows here after the office enters it.</div>
        </>
      )}</StateView>
    </MobileScreen>
  );
}
