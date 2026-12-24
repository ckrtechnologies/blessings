// A-27 Leave Requests — matches prototype/admin-panel/features/staff/screens/A27LeaveRequests.jsx
import { useState } from 'react';
import { IconCheck, IconX } from '@tabler/icons-react';
import { Badge, Button, DataTable, SearchableSelect } from '../../../shared/ui/index.js';
import { formatDate } from '../../../shared/utils/format.js';
import { useDecideLeaveRequestMutation, useGetLeaveRequestsQuery } from '../api.js';

const STATUS_OPTS = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

export default function A27LeaveRequests() {
  const [statusFilter, setStatusFilter] = useState('pending');
  const { data, isLoading } = useGetLeaveRequestsQuery(statusFilter);
  const [decide, { isLoading: deciding }] = useDecideLeaveRequestMutation();

  const columns = [
    { key: 'code', label: 'ID' },
    { key: 'staffName', label: 'Staff', render: (r) => <strong>{r.staffName}</strong> },
    { key: 'leaveTypeName', label: 'Category' },
    { key: 'fromDate', label: 'From', render: (r) => formatDate(r.fromDate) },
    { key: 'toDate', label: 'To', render: (r) => formatDate(r.toDate) },
    { key: 'days', label: 'Days' },
    { key: 'reason', label: 'Reason' },
    { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
    {
      key: 'actions',
      label: 'Decision',
      render: (r) =>
        r.status === 'pending' ? (
          <div style={{ display: 'flex', gap: 6 }}>
            <Button
              style={{ height: 28, padding: '0 8px', fontSize: 11 }}
              disabled={deciding}
              onClick={(e) => {
                e.stopPropagation();
                decide({ id: r.id, decision: 'approved' });
              }}
            >
              <IconCheck size={13} /> Approve
            </Button>
            <Button
              variant="secondary"
              style={{ height: 28, padding: '0 8px', fontSize: 11 }}
              disabled={deciding}
              onClick={(e) => {
                e.stopPropagation();
                decide({ id: r.id, decision: 'rejected', note: 'Schedule conflict' });
              }}
            >
              <IconX size={13} /> Reject
            </Button>
          </div>
        ) : (
          r.decisionNote || '—'
        ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ width: 240 }}>
        <SearchableSelect
          label="Status"
          allLabel="All Requests"
          options={STATUS_OPTS}
          value={statusFilter}
          onChange={setStatusFilter}
        />
      </div>

      {isLoading ? (
        <div style={{ padding: 24 }}>Loading leave requests…</div>
      ) : (
        <DataTable
          columns={columns}
          rows={data?.data || []}
          exportName="blessings-leave-requests"
          searchPlaceholder="Search staff or leave type…"
          emptyText="No leave requests for this status."
        />
      )}
    </div>
  );
}
