import { useMemo, useState } from 'react';
import { IconEdit, IconPlus, IconSearch } from '@tabler/icons-react';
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
import p from '@shared/web/page.module.css';

export const meta = { id: 'FD-18', title: 'Specialities', path: 'specialities', section: 'Management', states: ['default', 'loading', 'empty'] };
const DEFAULT_FORM = { name: '', short: '', active: 'Active' };

export default function FD18Specialities() {
  const toast = useToast();
  const { specialities, therapists, students, addSpeciality, updateSpeciality } = useProtoStore();
  const [statusFilter, setStatusFilter] = useState('All');
  const [term, setTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(DEFAULT_FORM);

  const enriched = useMemo(() => {
    return specialities.map((sp) => {
      const teacherCount = therapists.filter((t) => t.speciality === sp.name).length;
      const studentCount = students.filter((s) => s.status === 'Active' && (s.therapies || []).some((x) => x.t === sp.id)).length;
      return { ...sp, teacherCount, studentCount, statusLabel: sp.active ? 'Active' : 'Inactive' };
    });
  }, [specialities, therapists, students]);

  const q = useMockQuery(() => enriched, [enriched]);

  const rows = useMemo(() => {
    return (q.data || []).filter((sp) => {
      if (statusFilter !== 'All' && sp.statusLabel !== statusFilter) return false;
      if (term && !(sp.name + sp.short).toLowerCase().includes(term.toLowerCase())) return false;
      return true;
    });
  }, [q.data, statusFilter, term]);

  const openAdd = () => {
    setEditingId(null);
    setForm(DEFAULT_FORM);
    setModalOpen(true);
  };

  const openEdit = (sp) => {
    setEditingId(sp.id);
    setForm({ name: sp.name, short: sp.short, active: sp.active ? 'Active' : 'Inactive' });
    setModalOpen(true);
  };

  const save = async () => {
    if (!form.name.trim()) return;
    try {
      if (editingId) {
        await updateSpeciality(editingId, { name: form.name.trim(), short: form.short.trim() || form.name.trim(), active: form.active === 'Active' });
        toast(`Updated speciality ${form.name}`);
      } else {
        await addSpeciality({ name: form.name, short: form.short, active: form.active === 'Active' });
        toast(`Added speciality ${form.name}`);
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to save speciality'));
    }
  };

  const exportHeaders = ['ID', 'Speciality', 'Short Name', 'Teachers', 'Active Students', 'Status'];
  const exportRows = rows.map((sp) => [sp.id, sp.name, sp.short, sp.teacherCount, sp.studentCount, sp.statusLabel]);
  const onCsv = () => { exportExcel('blessings-specialities.csv', exportHeaders, exportRows); toast(`Exported ${rows.length} specialities to CSV`); };
  const onPdf = () => { if (!exportPdf('Specialities Master', exportHeaders, exportRows)) toast('Allow popups to export PDF'); };
  const activeFilters = (statusFilter !== 'All' ? 1 : 0) + (term ? 1 : 0);

  const cols = [
    { key: 'name', label: 'Speciality', render: (sp) => <b>{sp.name}</b> },
    { key: 'short', label: 'Short Name', render: (sp) => sp.short },
    { key: 'teacherCount', label: 'Teachers', num: true, render: (sp) => sp.teacherCount },
    { key: 'studentCount', label: 'Students', num: true, render: (sp) => sp.studentCount },
    { key: 'statusLabel', label: 'Status', render: (sp) => <Badge>{sp.statusLabel}</Badge> },
    { key: 'act', label: 'Actions', num: true, sort: false, render: (sp) => (
      <span className={p.tblActs}>
        <button type="button" className={p.tblBtn} onClick={() => openEdit(sp)}><IconEdit size={14} />Edit</button>
      </span>
    ) },
  ];

  return (
    <>
      <PageHeader
        title="Specialities"
        desc="Manage therapy types & specialities used across Teachers, Rooms, Admissions, and Sessions."
        actions={<Button size="sm" block={false} onClick={openAdd}><IconPlus size={18} />Add speciality</Button>}
      />

      <DataTable
        q={q}
        columns={cols}
        rows={rows}
        empty="No specialities configured"
        onExportCsv={onCsv}
        onExportPdf={onPdf}
        activeFilterCount={activeFilters}
        toolbar={<>
          <label className={p.search}><IconSearch size={18} /><input placeholder="Search speciality or short name…" value={term} onChange={(e) => setTerm(e.target.value)} /></label>
          {['All', 'Active', 'Inactive'].map((x) => <Chip key={x} active={statusFilter === x} onClick={() => setStatusFilter(x)}>{x}</Chip>)}
        </>}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? `Edit speciality · ${form.name}` : 'Add speciality'}
        width="md"
        footer={<><Button size="sm" block={false} variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button><Button size="sm" block={false} disabled={!form.name.trim()} onClick={save}>{editingId ? 'Save changes' : 'Add speciality'}</Button></>}
      >
        <Section title="Speciality details">
          <Input label="Speciality name *" value={form.name} onChange={(e) => setForm((x) => ({ ...x, name: e.target.value }))} placeholder="e.g. Music Therapy" />
          <Input label="Short label" value={form.short} onChange={(e) => setForm((x) => ({ ...x, short: e.target.value }))} placeholder="e.g. Music" />
          <SearchSelect label="Status" value={form.active} onChange={(v) => setForm((x) => ({ ...x, active: v }))} options={['Active', 'Inactive'].map((s) => ({ value: s, label: s }))} />
        </Section>
      </Modal>
    </>
  );
}
