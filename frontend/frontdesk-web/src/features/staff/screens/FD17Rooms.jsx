import { useMemo, useState } from 'react';
import { IconCalendarTime, IconEdit, IconPlus, IconSearch } from '@tabler/icons-react';
import { Badge, Button, Chip, Input, Modal } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import { Section } from '@shared/web/FormGrid';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import useGo from '../../../hooks/useGo';
import p from '@shared/web/page.module.css';

export const meta = { id: 'FD-17', title: 'Rooms', path: 'rooms', section: 'Management', states: ['default', 'loading', 'empty'] };
const DEFAULT_FORM = { name: '', floor: 'Ground Floor', type: 'Speech Therapy', capacity: '2', status: 'Active' };

export default function FD17Rooms() {
  const go = useGo();
  const toast = useToast();
  const { rooms, specialities, students, timetables, addRoom, updateRoom } = useProtoStore();
  const [statusFilter, setStatusFilter] = useState('All');
  const [term, setTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(DEFAULT_FORM);

  const enriched = useMemo(() => {
    return rooms.map((r) => {
      const bookedSlots = students
        .filter((s) => s.status === 'Active')
        .reduce(
          (sum, s) => sum + (timetables[s.id] || []).reduce((dSum, d) => dSum + (d.sessions || []).filter((x) => x.room === r.name).length, 0),
          0
        );
      return { ...r, bookedSlots };
    });
  }, [rooms, students, timetables]);

  const q = useMockQuery(() => enriched, [enriched]);

  const rows = useMemo(() => {
    return (q.data || []).filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (term && !(r.name + r.floor + r.type).toLowerCase().includes(term.toLowerCase())) return false;
      return true;
    });
  }, [q.data, statusFilter, term]);

  const openAdd = () => {
    setEditingId(null);
    setForm(DEFAULT_FORM);
    setModalOpen(true);
  };

  const openEdit = (r) => {
    setEditingId(r.id);
    setForm({ name: r.name, floor: r.floor, type: r.type, capacity: String(r.capacity || 2), status: r.status || 'Active' });
    setModalOpen(true);
  };

  const save = async () => {
    if (!form.name.trim()) return;
    const cap = Number(form.capacity);
    if (!Number.isInteger(cap) || cap < 1 || cap > 20) {
      toast.error('Room capacity must be a whole number between 1 and 20');
      return;
    }
    try {
      if (editingId) {
        await updateRoom(editingId, { name: form.name.trim(), floor: form.floor, type: form.type, capacity: cap, status: form.status });
        toast(`Updated ${form.name}`);
      } else {
        await addRoom({ ...form, capacity: cap });
        toast(`Added ${form.name}`);
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to save room'));
    }
  };

  const exportHeaders = ['S.No', 'Room', 'Floor', 'Focus / Type', 'Capacity', 'Booked Slots/wk', 'Status'];
  const exportRows = rows.map((r, i) => [i + 1, r.name, r.floor, r.type, r.capacity, r.bookedSlots, r.status]);
  const onCsv = () => { exportExcel('blessings-rooms.csv', exportHeaders, exportRows); toast(`Exported ${rows.length} rooms to CSV`); };
  const onPdf = () => { if (!exportPdf('Rooms Master', exportHeaders, exportRows)) toast('Allow popups to export PDF'); };
  const activeFilters = (statusFilter !== 'All' ? 1 : 0) + (term ? 1 : 0);

  const cols = [
    { key: 'name', label: 'Room', render: (r) => <b>{r.name}</b> },
    { key: 'floor', label: 'Floor', render: (r) => r.floor },
    { key: 'type', label: 'Focus / Type', render: (r) => r.type },
    { key: 'capacity', label: 'Capacity', num: true, render: (r) => `${r.capacity} kids` },
    { key: 'bookedSlots', label: 'Sessions/wk', num: true, render: (r) => `${r.bookedSlots} booked` },
    { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
    { key: 'act', label: 'Actions', num: true, sort: false, render: (r) => (
      <span className={p.tblActs} onClick={(ev) => ev.stopPropagation()}>
        <button type="button" className={p.tblBtn} onClick={() => openEdit(r)}><IconEdit size={14} />Edit</button>
        <button type="button" className={[p.tblBtn, p.tblBtnSec].join(' ')} onClick={() => go('sessions')}><IconCalendarTime size={14} />Sessions</button>
      </span>
    ) },
  ];

  return (
    <>
      <PageHeader
        title="Rooms"
        desc="Therapy rooms master list, capacity, and weekly session occupancy."
        actions={<Button size="sm" block={false} onClick={openAdd}><IconPlus size={18} />Add room</Button>}
      />

      <DataTable
        q={q}
        columns={cols}
        rows={rows}
        empty="No rooms configured"
        onExportCsv={onCsv}
        onExportPdf={onPdf}
        activeFilterCount={activeFilters}
        toolbar={<>
          <label className={p.search}><IconSearch size={18} /><input placeholder="Search room, floor or type…" value={term} onChange={(e) => setTerm(e.target.value)} /></label>
          {['All', 'Active', 'Maintenance'].map((x) => <Chip key={x} active={statusFilter === x} onClick={() => setStatusFilter(x)}>{x}</Chip>)}
        </>}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? `Edit room · ${form.name}` : 'Add room'}
        width="md"
        footer={<><Button size="sm" block={false} variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button><Button size="sm" block={false} disabled={!form.name.trim()} onClick={save}>{editingId ? 'Save changes' : 'Add room'}</Button></>}
      >
        <Section title="Room details">
          <Input label="Room name *" value={form.name} onChange={(e) => setForm((x) => ({ ...x, name: e.target.value }))} placeholder="e.g. Room 5" />
          <SearchSelect label="Floor" value={form.floor} onChange={(v) => setForm((x) => ({ ...x, floor: v }))} options={['Ground Floor', '1st Floor', '2nd Floor'].map((f) => ({ value: f, label: f }))} />
          <SearchSelect label="Focus / Type" value={form.type} onChange={(v) => setForm((x) => ({ ...x, type: v }))} options={[...specialities.map((t) => ({ value: t.name, label: t.name })), { value: 'Behaviour & Sensory', label: 'Behaviour & Sensory' }, { value: 'General Therapy', label: 'General Therapy' }]} />
          <Input label="Capacity (children)" type="number" min={1} max={20} value={form.capacity} onChange={(e) => setForm((x) => ({ ...x, capacity: e.target.value }))} />
          <SearchSelect label="Status" value={form.status} onChange={(v) => setForm((x) => ({ ...x, status: v }))} options={['Active', 'Maintenance'].map((s) => ({ value: s, label: s }))} />
        </Section>
      </Modal>
    </>
  );
}
