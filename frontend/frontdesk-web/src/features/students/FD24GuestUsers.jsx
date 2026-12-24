// FD-24 Guest Users — 1:1 prototype PageHeader + DataTable wired to deskApi
import { useMemo, useState } from 'react';
import { IconSearch } from '@tabler/icons-react';
import { Avatar, Badge } from '@shared/ui';
import { formatDate } from '@shared/utils/format';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useGetGuestUsersQuery } from '../deskApi';
import p from '@shared/web/page.module.css';

export function FD24GuestUsers() {
  const [term, setTerm] = useState('');
  const { data: guests = [], isLoading, error, refetch } = useGetGuestUsersQuery();

  const rows = useMemo(() => {
    return guests.filter((g) => {
      const hay = `${g.fullName || ''} ${g.phone || ''}`.toLowerCase();
      return !term || hay.includes(term.toLowerCase());
    });
  }, [guests, term]);

  const cols = [
    {
      key: 'fullName',
      label: 'Guest',
      render: (r) => (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <Avatar id={r.id} name={r.fullName || 'Guest'} size="xs" />
          <b>{r.fullName || '—'}</b>
        </span>
      ),
    },
    { key: 'phone', label: 'Mobile', render: (r) => r.phone || '—' },
    { key: 'createdAt', label: 'Registered', render: (r) => (r.createdAt ? formatDate(r.createdAt) : '—') },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <Badge tone={r.status === 'converted' ? 'green' : 'amber'}>{r.status || 'guest'}</Badge>,
    },
  ];

  return (
    <>
      <PageHeader
        title="Guest Users"
        desc="Prospective parents who signed up on the mobile app to browse Learn content and book OPD."
      />
      <DataTable
        q={{ status: isLoading ? 'loading' : error ? 'error' : 'ready', error, refetch }}
        columns={cols}
        rows={rows}
        empty="No guest signups yet"
        activeFilterCount={term ? 1 : 0}
        onExportCsv={() =>
          exportExcel(
            'blessings-fd-guests.csv',
            ['Name', 'Mobile', 'Registered', 'Status'],
            rows.map((r) => [r.fullName || '', r.phone || '', r.createdAt || '', r.status || 'guest'])
          )
        }
        onExportPdf={() =>
          exportPdf(
            'Guest Users',
            ['Name', 'Mobile', 'Registered', 'Status'],
            rows.map((r) => [r.fullName || '', r.phone || '', r.createdAt || '', r.status || 'guest'])
          )
        }
        toolbar={
          <label className={p.search}>
            <IconSearch size={18} />
            <input placeholder="Search guest name or mobile…" value={term} onChange={(e) => setTerm(e.target.value)} />
          </label>
        }
      />
    </>
  );
}

export default FD24GuestUsers;
