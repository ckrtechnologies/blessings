import { useState } from 'react';
import { IconReceipt2, IconSearch } from '@tabler/icons-react';
import { Chip, Input, StateView, ListRow } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useMockQuery from '@shared/hooks/useMockQuery';
import { formatINR, formatDate, monthLabel } from '@shared/utils/format';
import useGo from '../../../hooks/useGo';
import useChild from '../../../hooks/useChild';
import s from '../receipts.module.css';
import c from '../../../components/Card/screen.module.css';

export const meta = { id: 'P-10', title: 'Receipts', path: 'receipts', section: 'Fees', header: 'stack', appTitle: 'Receipts', back: 'fees', tabBar: false, states: ['default', 'loading', 'empty', 'error'] };
const MODES = ['All', 'Online', 'Cash'];

export default function P10Receipts() {
  const go = useGo();
  const b = useChild();
  const [mode, setMode] = useState('All');
  const [term, setTerm] = useState('');
  const q = useMockQuery(() => b.receipts, [b.child.id, b.receipts.length]);
  return (
    <MobileScreen>
      <div className={s.search}><Input icon={IconSearch} placeholder="Search receipt no. or month" value={term} onChange={(e) => setTerm(e.target.value)} /></div>
      <div className={c.chips}>{MODES.map((m) => <Chip key={m} active={mode === m} onClick={() => setMode(m)}>{m}</Chip>)}</div>
      <StateView q={q} empty="No receipts yet" emptyText="Receipts appear here after every payment, online or at the centre." emptyAction="Pay fees" onEmptyAction={() => go('pay')}>{(list) => {
        const rows = list.filter((r) => (mode === 'All' || (mode === 'Cash' ? r.mode === 'Cash' : r.mode !== 'Cash')) && (r.no + monthLabel(r.month)).toLowerCase().includes(term.toLowerCase()));
        if (!rows.length) return <ListRow icon={IconSearch} title="No matching receipts" subtitle="Try another search or filter" />;
        return rows.map((r) => (
          <ListRow key={r.no} icon={IconReceipt2} title={`${monthLabel(r.month)} fee`} subtitle={`${r.no} · ${formatDate(r.date)}`} right={formatINR(r.amount)} meta={r.mode === 'Cash' ? 'Cash' : 'Online'} onClick={() => go(`receipt/${encodeURIComponent(r.no)}`)} />
        ));
      }}</StateView>
    </MobileScreen>
  );
}
