import { useMemo, useState } from 'react';
import { IconCheck, IconFileDescription, IconSearch, IconX } from '@tabler/icons-react';
import { Badge, Button, Chip, Input, Modal } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import DataTable from '@shared/web/DataTable';
import { LeaveDecisionSchema } from '@validation/schemas';
import { validateWithZod } from '@validation/validate';
import { useDecideLeaveRequestMutation, useGetLeaveRequestsQuery } from '../../../store/adminApi';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-27', title: 'Leave Requests', path: 'leave-requests', section: 'Staff', states: ['default', 'loading', 'error'] };

const TONE = { pending: 'warn', approved: 'success', rejected: 'danger' };
const toIso = (v) => (v ? String(v).slice(0, 10) : '');

export default function A27LeaveRequests() {
  const go = useGo();
  const toast = useToast();
  const [statusFilter, setStatusFilter] = useState('pending');
  const [term, setTerm] = useState('');
  const [selected, setSelected] = useState(null);
  const [note, setNote] = useState('');

  const leaveQ = useGetLeaveRequestsQuery(statusFilter !== 'all' ? { status: statusFilter } : {});
  const [decide, { isLoading: deciding }] = useDecideLeaveRequestMutation();

  const rows = useMemo(() => {
    const list = Array.isArray(leaveQ.data) ? leaveQ.data : leaveQ.data?.items || [];
    const q = term.trim().toLowerCase();
    return list.filter((l) => !q || `${l.code || ''} ${l.userName || ''} ${l.reason || ''}`.toLowerCase().includes(q));
  }, [leaveQ.data, term]);

  const handleDecision = async (decision) => {
    if (!selected) return;
    const v = validateWithZod(LeaveDecisionSchema, { decision, note: note.trim() || null });
    if (!v.ok) {
      toast.error(v.firstError || 'Invalid decision');
      return;
    }
    try {
      await decide({ id: selected.id, ...v.data }).unwrap();
      toast(`${decision === 'approved' ? 'Approved' : 'Rejected'} ${selected.code}`);
      setSelected(null);
      setNote('');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to process leave request'));
    }
  };

  return (
    <>
      <DataTable
        q={leaveQ}
        rows={rows}
        title={`Leave Requests (${rows.length})`}
        activeFilterCount={(term.trim() ? 1 : 0) + (statusFilter !== 'pending' ? 1 : 0)}
        columns={[
          { key: 'code', label: 'Code', render: (l) => <b>{l.code}</b> },
          { key: 'userName', label: 'Staff', render: (l) => <b>{l.userName || 'Staff'}</b> },
          { key: 'leaveTypeId', label: 'Type', render: (l) => l.leaveTypeName || l.leaveTypeId },
          { key: 'fromDate', label: 'From', render: (l) => formatDate(toIso(l.fromDate)) },
          { key: 'toDate', label: 'To', render: (l) => formatDate(toIso(l.toDate)) },
          { key: 'reason', label: 'Reason', render: (l) => l.reason || '—' },
          { key: 'status', label: 'Status', render: (l) => <Badge tone={TONE[l.status] || 'brand'}>{l.status}</Badge> },
          {
            key: 'actions',
            label: 'Action',
            sort: false,
            render: (l) => (
              <Button size="xs" block={false} variant={l.status === 'pending' ? 'primary' : 'outline'} onClick={() => { setSelected(l); setNote(l.decisionNote || ''); }}>
                {l.status === 'pending' ? 'Review' : 'View'}
              </Button>
            ),
          },
        ]}
        toolbar={
          <>
            <label className={s.search}>
              <IconSearch size={16} />
              <input placeholder="Search staff, code or reason…" value={term} onChange={(e) => setTerm(e.target.value)} />
            </label>
            {[
              ['pending', 'Pending'],
              ['approved', 'Approved'],
              ['rejected', 'Rejected'],
              ['all', 'All'],
            ].map(([val, lbl]) => (
              <Chip key={val} active={statusFilter === val} onClick={() => setStatusFilter(val)}>{lbl}</Chip>
            ))}
            <Button size="xs" block={false} variant="outline" onClick={() => go('leave-policy')}>
              <IconFileDescription size={14} />Leave Policy
            </Button>
          </>
        }
        empty="No leave requests"
        onExportCsv={() => { exportExcel('leave-requests.csv', ['Code', 'Staff', 'From', 'To', 'Status'], rows.map((l) => [l.code, l.userName, toIso(l.fromDate), toIso(l.toDate), l.status])); toast('Exported'); }}
        onExportPdf={() => { exportPdf('Blessings — Leave Requests', ['Code', 'Staff', 'From', 'To', 'Status'], rows.map((l) => [l.code, l.userName, toIso(l.fromDate), toIso(l.toDate), l.status])); }}
      />

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected ? `Leave ${selected.code}` : 'Leave'} size="sm">
        {selected && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className={s.kv}>Staff<b>{selected.userName || '—'}</b></div>
            <div className={s.kv}>Dates<b>{formatDate(toIso(selected.fromDate))} – {formatDate(toIso(selected.toDate))}</b></div>
            <div className={s.kv}>Reason<b>{selected.reason}</b></div>
            {selected.status === 'pending' ? (
              <>
                <Input label="Decision Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <Button size="sm" block={false} variant="danger" disabled={deciding} onClick={() => handleDecision('rejected')}><IconX size={14} />Reject</Button>
                  <Button size="sm" block={false} loading={deciding} disabled={deciding} onClick={() => handleDecision('approved')}><IconCheck size={14} />Approve</Button>
                </div>
              </>
            ) : (
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button size="sm" block={false} variant="outline" onClick={() => setSelected(null)}>Close</Button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
