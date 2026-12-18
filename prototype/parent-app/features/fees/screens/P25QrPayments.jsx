import { IconCircleCheck, IconClockHour4, IconUpload, IconAlertCircle } from '@tabler/icons-react';
import { useLocation } from 'react-router-dom';
import { Badge, Button, ListRow, SectionTitle, StateView } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useMockQuery from '@shared/hooks/useMockQuery';
import { formatINR, monthLabel } from '@shared/utils/format';
import useGo from '../../../hooks/useGo';
import useChild from '../../../hooks/useChild';
import s from '../fees.module.css';

export const meta = { id: 'P-25', title: 'QR Payment Status (Verify / Reject)', path: 'qr-payments', section: 'Fees', header: 'stack', appTitle: 'QR payments', back: 'fees', tabBar: false, states: ['default', 'loading', 'empty', 'error'] };
const Step = ({ on, icon: I, t, d }) => <div className={s.step}><span className={[s.dot, on ? s.dotOn : ''].join(' ')}><I size={16} /></span><span><b>{t}</b>{d}</span></div>;

export default function P25QrPayments() {
  const go = useGo();
  const just = new URLSearchParams(useLocation().search).get('just');
  const b = useChild();
  const q = useMockQuery(() => (just ? [{ id: 'QR-0047', month: '2026-12', amount: b.totalDue || b.child.fee, utr: '433519204871', uploaded: 'Just now', app: 'PhonePe', status: 'Pending' }, ...b.qr] : b.qr), [just]);
  return (
    <MobileScreen>
      <StateView q={q} empty="No QR payments yet" emptyText="Payments you make by scanning the centre's QR code appear here." emptyAction="Pay by QR" onEmptyAction={() => go('pay-qr')}>{(list) => {
        const cur = list.find((x) => x.status === 'Pending');
        return (
          <>
            {cur && (<>
              <SectionTitle>{just ? 'Submitted' : 'Waiting for the centre'}</SectionTitle>
              <div className={s.steps}>
                <Step on icon={IconCircleCheck} t="Proof uploaded" d={` · ${cur.uploaded} · UTR ${cur.utr}`} />
                <Step on icon={IconClockHour4} t="Pending verification" d=" · the centre checks it against the bank, usually within 1 working day" />
                <Step icon={IconCircleCheck} t="Receipt" d=" · appears in Receipts once verified. Please don't pay again." />
              </div>
            </>)}
            <SectionTitle>All QR payments</SectionTitle>
            {list.map((x) => (
              <div key={x.id}>
                <ListRow icon={x.status === 'Rejected' ? IconAlertCircle : IconCircleCheck} tone={x.status === 'Verified' ? 'success' : x.status === 'Rejected' ? 'error' : 'accent'} title={`${monthLabel(x.month)} fee · ${formatINR(x.amount)}`} subtitle={`UTR ${x.utr} · ${x.uploaded}`} meta={<Badge>{x.status === 'Pending' ? 'Pending' : x.status}</Badge>} onClick={x.receipt ? () => go('receipts') : undefined} />
                {x.status === 'Rejected' && <div className={s.reason}><b>Reason:</b> {x.reason}<div className={s.reasonAct}><Button size="sm" variant="secondary" onClick={() => go('pay-qr')}><IconUpload size={18} />Upload again</Button></div></div>}
              </div>
            ))}
          </>
        );
      }}</StateView>
    </MobileScreen>
  );
}
