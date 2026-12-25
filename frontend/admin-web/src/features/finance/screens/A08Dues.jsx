import { useMemo, useState } from 'react';
import { IconBell, IconCash, IconSearch } from '@tabler/icons-react';
import { Badge, Button, Chip } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate, formatINR, monthLabel } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import DataTable from '@shared/web/DataTable';
import { useGetDuesQuery, useSendFeeReminderMutation } from '../../../store/adminApi';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-08', title: 'Dues & Overdue', path: 'dues', section: 'Fees', states: ['default', 'loading', 'error'] };

const toRs = (paise) => Math.round(Number(paise || 0) / 100);
const toIso = (val) => {
  if (!val) return '';
  if (val instanceof Date) return val.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const str = String(val);
  return /^\d{4}-\d{2}-\d{2}/.test(str) ? str.slice(0, 10) : str;
};

const TONE = {
  due: 'brand',
  overdue: 'danger',
  part_paid: 'warn',
  awaiting_verification: 'info',
  paid: 'success',
};

export default function A08Dues() {
  const go = useGo();
  const toast = useToast();
  const duesQ = useGetDuesQuery();
  const [sendReminder, { isLoading: reminding }] = useSendFeeReminderMutation();
  const [term, setTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const rawRows = useMemo(() => {
    const list = Array.isArray(duesQ.data) ? duesQ.data : duesQ.data?.items || [];
    return list.map((r) => {
      const amount = toRs(r.amountPaise);
      const paid = toRs(r.paidPaise);
      return {
        ...r,
        monthYm: toIso(r.month).slice(0, 7),
        dueOnIso: toIso(r.dueOn),
        amountRs: amount,
        paidRs: paid,
        balanceRs: Math.max(0, amount - paid),
      };
    });
  }, [duesQ.data]);

  const rows = useMemo(() => {
    const q = term.trim().toLowerCase();
    return rawRows.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (q) {
        const hay = `${r.studentName || ''} ${r.admissionNo || ''} ${r.monthYm || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rawRows, statusFilter, term]);

  const totalBalanceRs = rows.reduce((sum, r) => sum + r.balanceRs, 0);
  const hdrs = ['S.No', 'Admission No', 'Student', 'Month', 'Due Date', 'Net Fee', 'Paid', 'Balance', 'Status'];
  const rws = rows.map((r, i) => [
    i + 1,
    r.admissionNo || '—',
    r.studentName || '—',
    monthLabel(r.monthYm),
    formatDate(r.dueOnIso),
    r.amountRs,
    r.paidRs,
    r.balanceRs,
    r.status,
  ]);

  return (
    <DataTable
      q={duesQ}
      rows={rows}
      title={`Open Dues (${rows.length} · ${formatINR(totalBalanceRs)})`}
      activeFilterCount={(term.trim() ? 1 : 0) + (statusFilter !== 'all' ? 1 : 0)}
      columns={[
        { key: 'sno', label: 'S.No', sort: false, render: (_r, i) => i + 1 },
        { key: 'admissionNo', label: 'Adm No', sortValue: (r) => r.admissionNo || '', render: (r) => <b>{r.admissionNo || '—'}</b> },
        { key: 'studentName', label: 'Student', sortValue: (r) => r.studentName || '', render: (r) => <b>{r.studentName || '—'}</b> },
        { key: 'monthYm', label: 'Month', sortValue: (r) => r.monthYm, render: (r) => monthLabel(r.monthYm) },
        { key: 'dueOnIso', label: 'Due Date', sortValue: (r) => r.dueOnIso, render: (r) => formatDate(r.dueOnIso) },
        { key: 'amountRs', label: 'Net Fee', num: true, sortValue: (r) => r.amountRs, render: (r) => formatINR(r.amountRs) },
        { key: 'paidRs', label: 'Paid', num: true, sortValue: (r) => r.paidRs, render: (r) => formatINR(r.paidRs) },
        { key: 'balanceRs', label: 'Balance', num: true, sortValue: (r) => r.balanceRs, render: (r) => <b style={{ color: 'var(--color-error)' }}>{formatINR(r.balanceRs)}</b> },
        { key: 'status', label: 'Status', sortValue: (r) => r.status, render: (r) => <Badge tone={TONE[r.status] || 'brand'}>{String(r.status).replace(/_/g, ' ')}</Badge> },
        {
          key: 'actions',
          label: 'Actions',
          sort: false,
          render: (r) => (
            <span style={{ display: 'inline-flex', gap: 6 }}>
              <Button
                size="xs"
                block={false}
                onClick={(ev) => {
                  ev.stopPropagation();
                  go(`record-payment?studentId=${r.studentId}&feeId=${r.id}`);
                }}
              >
                <IconCash size={13} />Record
              </Button>
              <Button
                size="xs"
                block={false}
                variant="outline"
                disabled={reminding}
                onClick={async (ev) => {
                  ev.stopPropagation();
                  try {
                    await sendReminder(r.id).unwrap();
                    toast(`Queued fee reminder for ${r.studentName}`);
                  } catch (err) {
                    toast.error(getApiErrorMessage(err, 'Unable to send reminder'));
                  }
                }}
              >
                <IconBell size={13} />Remind
              </Button>
            </span>
          ),
        },
      ]}
      toolbar={
        <>
          <label className={s.search}>
            <IconSearch size={16} />
            <input placeholder="Search student or admission no…" value={term} onChange={(e) => setTerm(e.target.value)} />
          </label>
          {[
            ['all', 'All'],
            ['due', 'Due'],
            ['overdue', 'Overdue'],
            ['part_paid', 'Part Paid'],
            ['awaiting_verification', 'Awaiting Verify'],
          ].map(([val, lbl]) => (
            <Chip key={val} active={statusFilter === val} onClick={() => setStatusFilter(val)}>{lbl}</Chip>
          ))}
        </>
      }
      empty="No pending dues"
      emptyText="All fee invoices are paid in full."
      onExportCsv={() => { exportExcel('blessings-dues.csv', hdrs, rws); toast('Exported dues to CSV'); }}
      onExportPdf={() => { if (!exportPdf('Blessings — Open Dues', hdrs, rws)) toast.error('Allow popups to export PDF'); }}
    />
  );
}
