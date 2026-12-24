// FD-02 Students Directory — 1:1 prototype PageHeader + DataTable + Avatar + SearchSelect wired to deskApi
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IconSearch } from '@tabler/icons-react';
import { Avatar, Badge, Chip } from '@shared/ui';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useGetStudentsQuery } from '../deskApi';
import p from '@shared/web/page.module.css';

export function FD02Students() {
  const navigate = useNavigate();
  const [term, setTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const { data: students = [], isLoading, error, refetch } = useGetStudentsQuery({});

  const rows = useMemo(() => {
    return students.filter((st) => {
      const status = (st.status || 'active').toLowerCase() === 'active' ? 'Active' : 'Inactive';
      if (statusFilter !== 'All' && status !== statusFilter) return false;
      const hay = `${st.admissionNo || ''} ${st.fullName || ''} ${st.parentName || ''} ${st.parentPhone || ''}`.toLowerCase();
      return !term || hay.includes(term.toLowerCase());
    });
  }, [students, term, statusFilter]);

  const cols = [
    {
      key: 'fullName',
      label: 'Student',
      sortValue: (r) => r.fullName,
      render: (r) => (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <Avatar id={r.id} name={r.fullName} size="xs" />
          <span>
            <b>{r.fullName}</b> <span className={p.muted}>· {r.admissionNo || 'Active'}</span>
          </span>
        </span>
      ),
    },
    {
      key: 'parentName',
      label: 'Parent',
      render: (r) => (
        <span>
          {r.parentName || '—'} <span className={p.muted}>· {r.parentPhone || ''}</span>
        </span>
      ),
    },
    {
      key: 'hoursPerDay',
      label: 'Plan',
      render: (r) => `${r.hoursPerDay || 1} hrs/day`,
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => (
        <Badge tone={(r.status || 'active') === 'active' ? 'green' : 'neutral'}>
          {r.status || 'active'}
        </Badge>
      ),
    },
  ];

  const activeFilters = (statusFilter !== 'All' ? 1 : 0) + (term ? 1 : 0);

  return (
    <>
      <PageHeader
        title="Students"
        desc="Active students directory. Click any student to open Student 360."
      />
      <DataTable
        q={{ status: isLoading ? 'loading' : error ? 'error' : 'ready', error, refetch }}
        columns={cols}
        rows={rows}
        onRow={(r) => navigate(`/students/${r.id}`)}
        empty="No students found"
        activeFilterCount={activeFilters}
        onExportCsv={() =>
          exportExcel(
            'blessings-fd-students.csv',
            ['Adm No', 'Student', 'Parent', 'Phone', 'Plan', 'Status'],
            rows.map((r) => [r.admissionNo || '', r.fullName, r.parentName || '', r.parentPhone || '', `${r.hoursPerDay || 1}h/day`, r.status || 'active'])
          )
        }
        onExportPdf={() =>
          exportPdf(
            'Students',
            ['Adm No', 'Student', 'Parent', 'Phone', 'Plan', 'Status'],
            rows.map((r) => [r.admissionNo || '', r.fullName, r.parentName || '', r.parentPhone || '', `${r.hoursPerDay || 1}h/day`, r.status || 'active'])
          )
        }
        toolbar={
          <>
            <label className={p.search}>
              <IconSearch size={18} />
              <input
                placeholder="Search student, admission no, parent…"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
              />
            </label>
            {['All', 'Active', 'Inactive'].map((x) => (
              <Chip key={x} active={statusFilter === x} onClick={() => setStatusFilter(x)}>
                {x}
              </Chip>
            ))}
          </>
        }
      />
    </>
  );
}

export default FD02Students;
