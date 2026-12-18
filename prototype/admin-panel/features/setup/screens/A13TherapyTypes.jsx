import { useMemo, useState } from 'react';
import { IconEdit, IconPlus, IconSearch } from '@tabler/icons-react';
import { Badge, Button, Chip, Input, Modal } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import { Section } from '@shared/web/FormGrid';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import p from '@shared/web/page.module.css';

export const meta = { id: 'A-13', title: 'Specialities', path: 'therapy-types', section: 'Setup', states: ['default', 'loading', 'empty'] };

export default function A13TherapyTypes() {
  const toast = useToast();
  const { specialities, therapists, students, addSpeciality, updateSpeciality } = useProtoStore();
  const [statusFilter, setStatusFilter] = useState('All');
  const [term, setTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: '', short: '', status: 'Active' });

  const enriched = useMemo(() => {
    return (specialities || []).map((sp) => {
      const tCount = therapists.filter((t) => (t.specialities || [t.speciality]).includes(sp.name)).length;
      const sCount = students.filter((st) => st.status === 'Active' && (st.therapies || []).some((x) => x.t === sp.id)).length;
      return { ...sp, tCount, sCount, status: sp.active !== false ? 'Active' : 'Inactive' };
    });
  }, [specialities, therapists, students]);

  const q = useMockQuery(() => enriched, [enriched]);

  const rows = useMemo(() => {
    return (q.data || []).filter((sp) => {
      if (statusFilter !== 'All' && sp.status !== statusFilter) return false;
      if (term && !(sp.name + sp.short).toLowerCase().includes(term.toLowerCase())) return false;
      return true;
    });
  }, [q.data, statusFilter, term]);

  const save = () => {
    if (!form.name.trim()) return;
    if (editingId) {
      updateSpeciality(editingId, { name: form.name.trim(), short: form.short.trim() || form.name.trim(), active: form.status === 'Active' });
      toast(`Updated ${form.name}`);
    } else {
      addSpeciality({ name: form.name.trim(), short: form.short.trim() || form.name.trim(), active: form.status === 'Active' });
      toast(`Added speciality ${form.name}`);
    }
    setModalOpen(false);
  };

  const exportHeaders = ['S.No', 'Speciality', 'Short Name', 'Teachers', 'Students', 'Status'];
  const exportRows = rows.map((sp, i) => [i + 1, sp.name, sp.short, sp.tCount, sp.sCount, sp.status]);
  const onCsv = () => { exportExcel('blessings-specialities.csv', exportHeaders, exportRows); toast(`Exported ${rows.length} specialities to CSV`); };
  const onPdf = () => { if (!exportPdf('Therapy Specialities', exportHeaders, exportRows)) toast('Allow popups to export PDF'); };

  const cols = [
    { key: 'sno', label: 'S.No', sort: false, render: (_sp, i) => <span className={p.muted}>{i + 1}</span> },
    { key: 'name', label: 'Speciality', render: (sp) => <b>{sp.name}</b> },
    { key: 'short', label: 'Short Name', render: (sp) => sp.short },
    { key: 'tCount', label: 'Teachers', num: true, render: (sp) => sp.tCount },
    { key: 'sCount', label: 'Students', num: true, render: (sp) => sp.sCount },
    { key: 'status', label: 'Status', render: (sp) => <Badge>{sp.status}</Badge> },
    { key: 'act', label: 'Actions', num: true, sort: false, render: (sp) => <button type="button" className={p.tblBtn} onClick={() => { setEditingId(sp.id); setForm({ name: sp.name, short: sp.short, status: sp.status }); setModalOpen(true); }}><IconEdit size={14} />Edit</button> },
  ];

  const activeFilters = (statusFilter !== 'All' ? 1 : 0) + (term ? 1 : 0);

  return (
    <>
      <PageHeader
        title="Specialities"
        desc="Manage therapy types & specialities shared across Admin and Front Desk."
        actions={<Button size="sm" block={false} onClick={() => { setEditingId(null); setForm({ name: '', short: '', status: 'Active' }); setModalOpen(true); }}><IconPlus size={18} />Add speciality</Button>}
      />
      <DataTable
        q={q}
        columns={cols}
        rows={rows}
        empty="No specialities found"
        onExportCsv={onCsv}
        onExportPdf={onPdf}
        activeFilterCount={activeFilters}
        toolbar={<>
          <label className={p.search}><IconSearch size={18} /><input placeholder="Search speciality…" value={term} onChange={(e) => setTerm(e.target.value)} /></label>
          {['All', 'Active', 'Inactive'].map((x) => <Chip key={x} active={statusFilter === x} onClick={() => setStatusFilter(x)}>{x}</Chip>)}
        </>}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? `Edit speciality · ${form.name}` : 'Add speciality'}
        width="sm"
        footer={<><Button size="sm" block={false} variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button><Button size="sm" block={false} disabled={!form.name.trim()} onClick={save}>{editingId ? 'Save' : 'Add'}</Button></>}
      >
        <Section title="Speciality details">
          <Input label="Speciality name *" value={form.name} onChange={(e) => setForm((x) => ({ ...x, name: e.target.value }))} />
          <Input label="Short name" value={form.short} onChange={(e) => setForm((x) => ({ ...x, short: e.target.value }))} />
          <SearchSelect label="Status" value={form.status} onChange={(v) => setForm((x) => ({ ...x, status: v }))} options={['Active', 'Inactive'].map((st) => ({ value: st, label: st }))} />
        </Section>
      </Modal>
    </>
  );
}
