import { useMemo, useState } from 'react';
import { IconSearch } from '@tabler/icons-react';
import { Badge } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import DataTable from '@shared/web/DataTable';
import { useGetGuestUsersQuery } from '../../../store/adminApi';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-34', title: 'Guest Users', path: 'guests', section: 'Students', states: ['default', 'loading', 'error'] };

export default function A34GuestUsers() {
  const toast = useToast();
  const [term, setTerm] = useState('');
  const guestsQ = useGetGuestUsersQuery();

  const rows = useMemo(() => {
    const list = Array.isArray(guestsQ.data) ? guestsQ.data : guestsQ.data?.items || [];
    const q = term.trim().toLowerCase();
    return list.filter((g) => {
      if (!q) return true;
      return `${g.code || ''} ${g.name || ''} ${g.mobile || ''}`.toLowerCase().includes(q);
    });
  }, [guestsQ.data, term]);

  const hdrs = ['S.No', 'Code', 'Name', 'Mobile', 'Status', 'Signed Up'];
  const rws = rows.map((g, i) => [i + 1, g.code || '—', g.name, g.mobile, g.convertedStudentId ? 'Converted' : 'Guest', formatDate(g.createdAt)]);

  return (
    <DataTable
      q={guestsQ}
      rows={rows}
      title={`Guest Users (${rows.length})`}
      activeFilterCount={term.trim() ? 1 : 0}
      columns={[
        { key: 'sno', label: 'S.No', sort: false, render: (_r, i) => i + 1 },
        { key: 'code', label: 'Code', sortValue: (g) => g.code || '', render: (g) => <b>{g.code || '—'}</b> },
        { key: 'name', label: 'Name', sortValue: (g) => g.name || '', render: (g) => <b>{g.name}</b> },
        { key: 'mobile', label: 'Mobile', render: (g) => g.mobile },
        { key: 'status', label: 'Status', render: (g) => <Badge tone={g.convertedStudentId ? 'success' : 'brand'}>{g.convertedStudentId ? 'Converted' : 'Guest'}</Badge> },
        { key: 'createdAt', label: 'Signed Up', sortValue: (g) => g.createdAt || '', render: (g) => formatDate(g.createdAt) },
      ]}
      toolbar={
        <label className={s.search}>
          <IconSearch size={16} />
          <input placeholder="Search guest name, code or mobile…" value={term} onChange={(e) => setTerm(e.target.value)} />
        </label>
      }
      empty="No guest sign-ups yet"
      emptyText="Guest users from the parent app walkthrough will appear here."
      onExportCsv={() => { exportExcel('blessings-guests.csv', hdrs, rws); toast('Exported guests to CSV'); }}
      onExportPdf={() => { if (!exportPdf('Blessings — Guest Users', hdrs, rws)) toast.error('Allow popups to export PDF'); }}
    />
  );
}
