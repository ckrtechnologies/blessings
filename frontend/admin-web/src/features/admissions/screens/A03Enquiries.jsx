// A-03 Enquiries — matches prototype/admin-panel/features/admissions/screens/A03Enquiries.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, DataTable, SearchableSelect } from '../../../shared/ui/index.js';
import { formatDate } from '../../../shared/utils/format.js';
import { useGetEnquiriesQuery } from '../api.js';

const STATUS_OPTS = [
  { value: 'new', label: 'New' },
  { value: 'follow_up', label: 'Follow Up' },
  { value: 'appointment_booked', label: 'OPD Booked' },
  { value: 'converted', label: 'Converted' },
  { value: 'not_interested', label: 'Lost' },
];

export default function A03Enquiries() {
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState('');
  const { data, isLoading, isError, refetch } = useGetEnquiriesQuery({ status: statusFilter });
  const rows = data?.data || [];

  const columns = [
    { key: 'code', label: 'ID' },
    {
      key: 'childName',
      label: 'Child',
      render: (r) => (
        <strong>
          {r.childName} ({r.childAge}y)
        </strong>
      ),
    },
    { key: 'parentName', label: 'Parent' },
    { key: 'mobile', label: 'Mobile' },
    { key: 'concern', label: 'Concern' },
    { key: 'source', label: 'Source' },
    { key: 'intakeStatus', label: 'Intake', render: (r) => <Badge>{r.intakeStatus}</Badge> },
    { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
    { key: 'createdAt', label: 'Logged', render: (r) => formatDate(r.createdAt) },
  ];

  if (isError) {
    return (
      <div style={{ padding: 20 }}>
        Unable to load enquiries. <Button onClick={refetch}>Retry</Button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ width: 260 }}>
        <SearchableSelect
          label="Stage"
          allLabel="All Enquiries"
          options={STATUS_OPTS}
          value={statusFilter}
          onChange={setStatusFilter}
        />
      </div>

      {isLoading ? (
        <div style={{ padding: 24 }}>Loading enquiries…</div>
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          exportName="blessings-enquiries"
          searchPlaceholder="Search child, parent, mobile, or code…"
          onRowClick={(r) => navigate(`/enquiries/${r.id}`, { state: { enquiry: r } })}
          emptyText="No enquiries found."
        />
      )}
    </div>
  );
}
