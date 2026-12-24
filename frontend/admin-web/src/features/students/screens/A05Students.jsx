// A-05 Students — matches prototype/admin-panel/features/students/screens/A05Students.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IconPlus } from '@tabler/icons-react';
import { Badge, Button, DataTable, SearchableSelect } from '../../../shared/ui/index.js';
import { formatDate } from '../../../shared/utils/format.js';
import { useGetStudentsQuery } from '../api.js';

const STATUS_OPTS = [
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'discharged', label: 'Discharged' },
];

export default function A05Students() {
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState('active');
  const { data, isLoading, isError, refetch } = useGetStudentsQuery({ status: statusFilter });

  const rows = data?.data || [];

  const columns = [
    { key: 'admissionNo', label: 'Adm No' },
    {
      key: 'name',
      label: 'Student',
      render: (r) => <strong>{r.name}</strong>,
    },
    { key: 'parentName', label: 'Parent' },
    { key: 'parentMobile', label: 'Mobile' },
    {
      key: 'hoursPerDay',
      label: 'Plan',
      render: (r) => `${r.hoursPerDay} hrs/day`,
    },
    {
      key: 'joinedOn',
      label: 'Admitted',
      render: (r) => formatDate(r.joinedOn),
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <Badge>{r.status}</Badge>,
    },
  ];

  if (isError) {
    return (
      <div style={{ padding: 20, background: 'var(--bg-surface)', borderRadius: 12 }}>
        Unable to load students. <Button onClick={refetch}>Retry</Button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ width: 240 }}>
          <SearchableSelect
            label="Status"
            allLabel="All Statuses"
            options={STATUS_OPTS}
            value={statusFilter}
            onChange={setStatusFilter}
          />
        </div>
        <Button onClick={() => navigate('/admit')}>
          <IconPlus size={16} /> Admit Student
        </Button>
      </div>

      {isLoading ? (
        <div style={{ padding: 24, color: 'var(--text-secondary)' }}>Loading students…</div>
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          exportName="blessings-students"
          searchPlaceholder="Search student, admission no, or mobile…"
          onRowClick={(r) => navigate(`/students/${r.id}`)}
          emptyText="No students found for this filter."
        />
      )}
    </div>
  );
}
