import { useMemo, useState } from 'react';
import { IconEdit, IconEye, IconPlus, IconSearch } from '@tabler/icons-react';
import { Avatar, Badge, Button, Chip } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import StaffFormModal from '../components/StaffFormModal';
import useGo from '../../../hooks/useGo';
import p from '@shared/web/page.module.css';

export const meta = { id: 'A-15', title: 'Users & Teachers', path: 'staff', section: 'Setup', states: ['default', 'loading', 'empty'] };

export default function A15StaffRoles() {
  const go = useGo();
  const toast = useToast();
  const { therapists, staffMembers } = useProtoStore();
  const [roleFilter, setRoleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [term, setTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPerson, setEditingPerson] = useState(null);

  const combined = useMemo(() => {
    const tRows = (therapists || []).map((t) => ({
      ...t,
      role: 'Teacher',
      dept: t.specialities?.length ? t.specialities.join(', ') : t.speciality,
    }));
    const sRows = (staffMembers || []).map((s) => ({
      ...s,
      role: s.role || 'Front Desk',
      dept: s.designation || 'Reception & Operations',
    }));
    return [...tRows, ...sRows];
  }, [therapists, staffMembers]);

  const q = useMockQuery(() => combined, [combined]);

  const rows = useMemo(() => {
    return (q.data || []).filter((x) => {
      if (roleFilter === 'Teachers' && x.role !== 'Teacher') return false;
      if (roleFilter === 'Front Desk' && x.role !== 'Front Desk') return false;
      if (statusFilter !== 'All' && (x.status || 'Active') !== statusFilter) return false;
      if (term && !(x.name + (x.empCode || '') + (x.dept || '') + (x.phone || '')).toLowerCase().includes(term.toLowerCase())) return false;
      return true;
    });
  }, [q.data, roleFilter, statusFilter, term]);

  const openAdd = () => {
    setEditingPerson(null);
    setModalOpen(true);
  };

  const openEdit = (person) => {
    setEditingPerson(person);
    setModalOpen(true);
  };

  const exportHeaders = ['S.No', 'Emp Code', 'Name', 'Role', 'Therapies / Dept', 'Phone', 'Joined', 'Status'];
  const exportRows = rows.map((x, i) => [i + 1, x.empCode || x.id, x.name, x.role, x.dept || '—', x.phone || '—', x.joiningDate || '—', x.status || 'Active']);
  const onCsv = () => { exportExcel('blessings-admin-staff.csv', exportHeaders, exportRows); toast(`Exported ${rows.length} staff to CSV`); };
  const onPdf = () => { if (!exportPdf('Teachers & Front Desk Staff', exportHeaders, exportRows)) toast('Allow popups to export PDF'); };

  const cols = [
    { key: 'sno', label: 'S.No', sort: false, render: (_x, i) => <span className={p.muted}>{i + 1}</span> },
    { key: 'name', label: 'Staff / Teacher', sortValue: (x) => x.name, render: (x) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Avatar id={x.avatar || x.id} name={x.name} role={x.role === 'Teacher' ? 'teacher' : 'frontdesk'} size="xs" /><span><b>{x.name}</b> <span className={p.muted}>({x.empCode || x.id})</span></span></span> },
    { key: 'role', label: 'Role', render: (x) => <Badge>{x.role}</Badge> },
    { key: 'dept', label: 'Therapies / Department', render: (x) => x.dept || '—' },
    { key: 'phone', label: 'Phone', render: (x) => x.phone || '—' },
    { key: 'joiningDate', label: 'Joined', render: (x) => (x.joiningDate ? formatDate(x.joiningDate) : '—') },
    { key: 'status', label: 'Status', render: (x) => <Badge>{x.status || 'Active'}</Badge> },
    { key: 'act', label: 'Actions', num: true, sort: false, render: (x) => (
      <span className={p.tblActs} onClick={(ev) => ev.stopPropagation()}>
        <button type="button" className={p.tblBtn} onClick={() => openEdit(x)}><IconEdit size={14} />Edit</button>
        <button type="button" className={[p.tblBtn, p.tblBtnPri].join(' ')} onClick={() => go(`staff-detail/${x.id}`)}><IconEye size={14} />View 360</button>
      </span>
    ) },
  ];

  const activeFilters = (roleFilter !== 'All' ? 1 : 0) + (statusFilter !== 'All' ? 1 : 0) + (term ? 1 : 0);

  return (
    <>
      <PageHeader
        title="Users & Teachers"
        desc="Create Front Desk staff or Teachers with full employment profiles and open their 360° view."
        actions={<Button size="sm" block={false} onClick={openAdd}><IconPlus size={18} />Add staff / teacher</Button>}
      />
      <DataTable
        q={q}
        columns={cols}
        rows={rows}
        onRow={(x) => go(`staff-detail/${x.id}`)}
        empty="No staff or teachers added yet"
        emptyText="Click Add staff / teacher to create a Front Desk or Teacher profile."
        onExportCsv={onCsv}
        onExportPdf={onPdf}
        activeFilterCount={activeFilters}
        toolbar={<>
          <label className={p.search}><IconSearch size={18} /><input placeholder="Search name, code, role or therapy…" value={term} onChange={(e) => setTerm(e.target.value)} /></label>
          {['All', 'Teachers', 'Front Desk'].map((x) => <Chip key={x} active={roleFilter === x} onClick={() => setRoleFilter(x)}>{x}</Chip>)}
          {['All', 'Active', 'Probation', 'On leave'].map((x) => <Chip key={x} active={statusFilter === x} onClick={() => setStatusFilter(x)}>{x}</Chip>)}
        </>}
      />

      <StaffFormModal open={modalOpen} onClose={() => setModalOpen(false)} initialPerson={editingPerson} />
    </>
  );
}
