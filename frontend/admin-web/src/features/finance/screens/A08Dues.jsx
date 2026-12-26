import { useMemo, useState } from 'react';
import { IconCash, IconFilter, IconRotate, IconSearch } from '@tabler/icons-react';
import { Avatar, Badge, Button, Chip } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate, formatINR, monthLabel } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import DataTable from '@shared/web/DataTable';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import { useGetDuesQuery } from '../../../store/adminApi';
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
  const [term, setTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState('all');
  const [studentStatusFilter, setStudentStatusFilter] = useState('all');
  const [filtersOpen, setFiltersOpen] = useState(true);

  const todayIst = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const apiOrigin = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1').replace(/\/api\/v1\/?$/, '');

  const rawRows = useMemo(() => {
    const list = Array.isArray(duesQ.data) ? duesQ.data : duesQ.data?.items || [];
    return list.map((r) => {
      const amount = toRs(r.amountPaise);
      const paid = toRs(r.paidPaise);
      const dueOnIso = toIso(r.dueOn);
      const status = r.status === 'due' && dueOnIso && dueOnIso < todayIst ? 'overdue' : r.status;
      const avatarSrc = r.avatarUrl
        ? (r.avatarUrl.startsWith('/cdn/') ? `${apiOrigin}${r.avatarUrl}` : r.avatarUrl)
        : r.studentId;
      return {
        ...r,
        status,
        avatarSrc,
        studentStatus: r.studentStatus || 'active',
        monthYm: toIso(r.month).slice(0, 7),
        dueOnIso,
        amountRs: amount,
        paidRs: paid,
        balanceRs: Math.max(0, amount - paid),
      };
    });
  }, [duesQ.data, todayIst, apiOrigin]);

  const monthOptions = useMemo(() => {
    const yms = [...new Set(rawRows.map((r) => r.monthYm).filter(Boolean))].sort().reverse();
    return yms.map((ym) => ({ value: ym, label: monthLabel(ym) }));
  }, [rawRows]);

  const rows = useMemo(() => {
    const q = term.trim().toLowerCase();
    return rawRows.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (monthFilter !== 'all' && r.monthYm !== monthFilter) return false;
      if (studentStatusFilter !== 'all' && r.studentStatus !== studentStatusFilter) return false;
      if (q) {
        const hay = `${r.studentName || ''} ${r.admissionNo || ''} ${r.monthYm || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rawRows, statusFilter, monthFilter, studentStatusFilter, term]);

  const activeFilters =
    (term.trim() ? 1 : 0) +
    (statusFilter !== 'all' ? 1 : 0) +
    (monthFilter !== 'all' ? 1 : 0) +
    (studentStatusFilter !== 'all' ? 1 : 0);

  const resetFilters = () => {
    setTerm('');
    setStatusFilter('all');
    setMonthFilter('all');
    setStudentStatusFilter('all');
  };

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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1, minHeight: 0 }}>
      {filtersOpen && (
        <div
          className={s.panel}
          style={{
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
            flex: 'none',
          }}
        >
          <div style={{ width: 170 }}>
            <SearchSelect
              compact
              allowAll
              allLabel="All Months"
              value={monthFilter}
              onChange={setMonthFilter}
              options={monthOptions}
              searchPlaceholder="Filter month…"
            />
          </div>
          <div style={{ width: 180 }}>
            <SearchSelect
              compact
              allowAll
              allLabel="All Student Statuses"
              value={studentStatusFilter}
              onChange={setStudentStatusFilter}
              options={[
                { value: 'active', label: 'Active Students' },
                { value: 'paused', label: 'Paused Students' },
                { value: 'discharged', label: 'Discharged Students' },
              ]}
              searchPlaceholder="Student status…"
            />
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            {[
              ['all', 'All'],
              ['due', 'Due'],
              ['overdue', 'Overdue'],
              ['part_paid', 'Part Paid'],
              ['awaiting_verification', 'Awaiting Verify'],
            ].map(([val, lbl]) => (
              <Chip key={val} active={statusFilter === val} onClick={() => setStatusFilter(val)}>{lbl}</Chip>
            ))}
          </div>
          {activeFilters > 0 && (
            <Button size="xs" block={false} variant="outline" onClick={resetFilters}>
              <IconRotate size={13} />Reset
            </Button>
          )}
        </div>
      )}

      <DataTable
        q={duesQ}
        rows={rows}
        onRow={(r) => go(`student/${r.studentId}`)}
        title={`Open Dues (${rows.length} · ${formatINR(totalBalanceRs)})`}
        activeFilterCount={activeFilters}
        columns={[
          { key: 'sno', label: 'S.No', sort: false, render: (_r, i) => i + 1 },
          { key: 'admissionNo', label: 'Adm No', sortValue: (r) => r.admissionNo || '', render: (r) => <b>{r.admissionNo || '—'}</b> },
          {
            key: 'studentName',
            label: 'Student',
            sortValue: (r) => r.studentName || '',
            render: (r) => (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Avatar id={r.avatarSrc} name={r.studentName || ''} size="xs" />
                <b>{r.studentName || '—'}</b>
              </span>
            ),
          },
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
            ),
          },
        ]}
        toolbar={
          <>
            <label className={s.search}>
              <IconSearch size={16} />
              <input placeholder="Search student or admission no…" value={term} onChange={(e) => setTerm(e.target.value)} />
            </label>
            <Button size="xs" block={false} variant="outline" onClick={() => setFiltersOpen((v) => !v)}>
              <IconFilter size={14} />{filtersOpen ? 'Hide Filters' : `Filters${activeFilters ? ` (${activeFilters})` : ''}`}
            </Button>
            <Button size="xs" block={false} onClick={() => go('record-payment')}>
              <IconCash size={14} />Record Payment
            </Button>
          </>
        }
        empty="No pending dues"
        emptyText="All fee invoices are paid in full."
        onExportCsv={() => { exportExcel('blessings-dues.csv', hdrs, rws); toast('Exported dues to CSV'); }}
        onExportPdf={() => { if (!exportPdf('Blessings — Open Dues', hdrs, rws)) toast.error('Allow popups to export PDF'); }}
      />
    </div>
  );
}
