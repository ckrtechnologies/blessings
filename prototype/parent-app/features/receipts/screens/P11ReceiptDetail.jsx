import { useParams } from 'react-router-dom';
import { IconDownload, IconReceipt2, IconShare } from '@tabler/icons-react';
import { Button, ListRow } from '@shared/ui';
import { LogoMark } from '@shared/ui/Logo';
import MobileScreen from '@shared/layout/MobileScreen';
import useToast from '@shared/hooks/useToast';
import useComingSoon from '@shared/hooks/useComingSoon';
import { formatINR, formatDate, monthLabel } from '@shared/utils/format';
import { exportReceiptPdf } from '@shared/utils/exportData';
import useChild from '../../../hooks/useChild';
import { centre } from '../../../data/content';
import s from '../receipts.module.css';
import c from '../../../components/Card/screen.module.css';

export const meta = { id: 'P-11', title: 'Receipt Detail (PDF)', path: 'receipt', section: 'Fees', header: 'stack', appTitle: 'Receipt', back: 'receipts', tabBar: false, states: ['default'] };

export default function P11ReceiptDetail() {
  const { '*': rest } = useParams();
  const toast = useToast();
  const soon = useComingSoon();
  const { child, receipts } = useChild();
  const no = rest ? decodeURIComponent(rest) : '';
  const r = receipts.find((x) => x.no === no) || receipts[0] || null;
  if (!r) {
    return (
      <MobileScreen sunken>
        <ListRow icon={IconReceipt2} title="No receipt yet" subtitle="Receipts appear here once a payment is recorded or verified." />
      </MobileScreen>
    );
  }
  return (
    <MobileScreen sunken cta={<div className={s.actions}>
      <Button variant="outline" onClick={() => soon({ title: 'Share receipt on WhatsApp', phase: 2, note: 'Phase 1 lets you download the PDF and share it yourself. Automatic WhatsApp / email receipts come in Phase 2.' })}><IconShare size={20} />Share</Button>
      <Button onClick={() => { if (!exportReceiptPdf({ ...r, ref: r.txn, enteredBy: r.by }, child)) toast('Allow popups to download receipt PDF'); }}><IconDownload size={20} />Download PDF</Button>
    </div>}>
      <div className={s.doc}>
        <div className={s.docHead}><LogoMark size={44} /><div><b>{centre.name}</b><span>{centre.address}</span></div></div>
        <div className={s.docTitle}><span>FEE RECEIPT</span><span>{r.no}</span></div>
        <div className={s.docBody}>
          <div className={c.kv}>Date<b>{formatDate(r.date)}</b></div>
          <div className={c.kv}>Student<b>{child.name}</b></div>
          <div className={c.kv}>Admission no.<b>{child.adm}</b></div>
          <div className={c.kv}>Parent<b>{child.parent}</b></div>
          <div className={c.kv}>Fee for<b>{monthLabel(r.month)} · {child.hours} hrs/day</b></div>
          <div className={c.kv}>Payment mode<b>{r.mode}</b></div>
          <div className={c.kv}>Transaction ID<b>{r.txn}</b></div>
          <div className={c.kv}>Received by<b>{r.by}</b></div>
        </div>
        <div className={s.docAmt}>Amount paid<b>{formatINR(r.amount)}</b></div>
        <div className={s.docFoot}>Computer-generated receipt · no signature required · GST: [TO BE PROVIDED]</div>
      </div>
    </MobileScreen>
  );
}
