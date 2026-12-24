// A-34 Guest Users — matches prototype/admin-panel/features/students/screens/A34GuestUsers.jsx
import { Badge, Button, DataTable } from '../../../shared/ui/index.js';
import { formatDate } from '../../../shared/utils/format.js';
import { useGetGuestUsersQuery } from '../api.js';

export default function A34GuestUsers() {
  const { data, isLoading, isError, refetch } = useGetGuestUsersQuery();
  const rows = data?.data || [];

  const columns = [
    { key: 'code', label: 'Guest ID' },
    { key: 'name', label: 'Name', render: (r) => <strong>{r.name}</strong> },
    { key: 'mobile', label: 'Mobile' },
    { key: 'joinedDate', label: 'Signed Up', render: (r) => formatDate(r.joinedDate) },
    { key: 'lastActiveAt', label: 'Last Active', render: (r) => formatDate(r.lastActiveAt) },
    { key: 'status', label: 'Status', render: () => <Badge tone="info">Guest</Badge> },
  ];

  if (isError) {
    return (
      <div style={{ padding: 20 }}>
        Failed to load guest users. <Button onClick={refetch}>Retry</Button>
      </div>
    );
  }

  return isLoading ? (
    <div style={{ padding: 24 }}>Loading guest users…</div>
  ) : (
    <DataTable
      columns={columns}
      rows={rows}
      exportName="blessings-guest-users"
      searchPlaceholder="Search guest name, mobile, or code…"
      emptyText="No guest users have signed up yet."
    />
  );
}
