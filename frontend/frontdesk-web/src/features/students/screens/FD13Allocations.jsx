import { useMemo, useState } from 'react';
import { IconPlus, IconSearch, IconTrash, IconUserCheck, IconCalendarTime } from '@tabler/icons-react';
import { Avatar, Badge, Button, Chip, Modal } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import { Section, Full } from '@shared/web/FormGrid';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import useGo from '../../../hooks/useGo';
import p from '@shared/web/page.module.css';

export const meta = { id: 'FD-13', title: 'Teacher–Student Allocation', path: 'allocations', section: 'Students', states: ['default', 'loading', 'empty', 'error'] };

export default function FD13Allocations() {
  const go = useGo();
  const toast = useToast();
  const { students, therapists, specialities, updateStudentAllocation } = useProtoStore();
  const therapistById = (id) => (id ? therapists.find((t) => t.id === id) || null : null);
  const therapyName = (id) => (specialities.find((s) => s.id === id) || {}).name || id;
  const [thFilter, setThFilter] = useState('all');
  const [term, setTerm] = useState('');
  const [editId, setEditId] = useState(null);
  const [rowsDraft, setRowsDraft] = useState([{ t: 'speech', th: '' }]);

  const q = useMockQuery(() => students, [students]);

  const rows = useMemo(() => {
    return (q.data || []).filter((x) => {
      if (thFilter !== 'all' && !(x.therapies || []).some((t) => t.th === thFilter)) return false;
      if (!(x.name + x.adm + x.parent).toLowerCase().includes(term.toLowerCase())) return false;
      return true;
    });
  }, [q.data, thFilter, term]);

  const openEditor = (student) => {
    const target = student || students[0];
    if (!target) {
      toast('Admit a student first before allocating teachers');
      go('students');
      return;
    }
    setEditId(target.id);
    setRowsDraft(target.therapies?.length ? target.therapies.map((x) => ({ ...x })) : [{ t: specialities[0]?.id || 'speech', th: therapists[0]?.id || '' }]);
  };

  const selectStudentInModal = (id) => {
    const st = students.find((x) => x.id === id);
    setEditId(id);
    if (st) {
      setRowsDraft(st.therapies?.length ? st.therapies.map((x) => ({ ...x })) : [{ t: specialities[0]?.id || 'speech', th: therapists[0]?.id || '' }]);
    }
  };

  const saveAllocation = async () => {
    if (!editId || !rowsDraft.length) return;
    try {
      await updateStudentAllocation(
        editId,
        rowsDraft.filter((r) => r.t && r.th).map((r) => ({ therapyTypeId: r.t, therapistId: r.th }))
      );
      const st = students.find((x) => x.id === editId);
      toast(`Updated teacher allocation for ${st?.name || 'student'}`);
      setEditId(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to update teacher allocation'));
    }
  };

  const exportHeaders = ['Admission No', 'Student', 'Parent', 'Phone', 'Therapy & Teacher Allocations'];
  const exportRows = rows.map((x) => [
    x.adm,
    x.name,
    x.parent,
    x.phone,
    (x.therapies || []).map((t) => `${therapyName(t.t)} → ${therapistById(t.th)?.name || 'Unassigned'}`).join('; '),
  ]);
  const onExcel = () => { exportExcel('blessings-allocations.csv', exportHeaders, exportRows); toast(`Exported ${rows.length} allocations to Excel (CSV)`); };
  const onPdf = () => { if (!exportPdf('Teacher–Student Allocations', exportHeaders, exportRows)) toast('Allow popups to export PDF'); };

  const cols = [
    { key: 'name', label: 'Student', sortValue: (x) => x.name, render: (x) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Avatar id={x.avatar || x.id} name={x.name} size="xs" /><span><b>{x.name}</b> <span className={p.muted}>({x.adm} · {x.age}y)</span></span></span> },
    { key: 'parent', label: 'Parent', sortValue: (x) => x.parent, render: (x) => <span>{x.parent} <span className={p.muted}>· {x.phone}</span></span> },
    { key: 'therapies', label: 'Assigned therapies & teachers', sort: false, render: (x) => {
      const list = (x.therapies || []).filter((t) => t.th && therapistById(t.th));
      if (!list.length) return <span className={p.muted}>No teacher allocated yet</span>;
      return (
        <span className={p.btnRow}>
          {list.map((t, i) => {
            const th = therapistById(t.th);
            return (
              <Badge key={`${t.t}-${t.th}-${i}`}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Avatar id={th.avatar || th.id} name={th.name} role="teacher" size="xs" />
                  {therapyName(t.t)} · {th.name}
                </span>
              </Badge>
            );
          })}
        </span>
      );
    } },
    { key: 'act', label: 'Actions', num: true, sort: false, render: (x) => (
      <span className={p.tblActs}>
        <button type="button" className={p.tblBtn} onClick={() => openEditor(x)}><IconUserCheck size={14} />Allocate</button>
        <button type="button" className={[p.tblBtn, p.tblBtnSec].join(' ')} onClick={() => go('sessions')}><IconCalendarTime size={14} />Book sessions</button>
      </span>
    ) },
  ];

  const activeFilters = (thFilter !== 'all' ? 1 : 0) + (term ? 1 : 0);

  return (
    <>
      <PageHeader
        title="Allocations"
        desc="Assign one or more therapies and teachers to each admitted student, then schedule their sessions."
        actions={<Button size="sm" block={false} onClick={() => openEditor(null)}><IconPlus size={18} />Allocate teacher</Button>}
      />

      <DataTable
        q={q}
        columns={cols}
        rows={rows}
        empty="No students admitted yet"
        emptyText="Admit a student from Enquiries or Students first, then allocate teachers here."
        onExportCsv={onExcel}
        onExportPdf={onPdf}
        activeFilterCount={activeFilters}
        toolbar={<>
          <label className={p.search}><IconSearch size={18} /><input placeholder="Search student, admission no. or parent" value={term} onChange={(e) => setTerm(e.target.value)} /></label>
          <Chip active={thFilter === 'all'} onClick={() => setThFilter('all')} count={students.length}>All teachers</Chip>
          {therapists.map((t) => (
            <Chip key={t.id} active={thFilter === t.id} onClick={() => setThFilter(t.id)} count={students.filter((s) => (s.therapies || []).some((x) => x.th === t.id)).length}>
              {t.name}
            </Chip>
          ))}
        </>}
      />

      <Modal
        open={!!editId}
        onClose={() => setEditId(null)}
        title="Allocate therapies & teachers"
        width="md"
        footer={<><Button size="sm" block={false} variant="outline" onClick={() => setEditId(null)}>Cancel</Button><Button size="sm" block={false} disabled={!therapists.length || !rowsDraft.some((r) => r.th)} onClick={saveAllocation}>Save allocation</Button></>}
      >
        {editId && (
          <Section title="Student & teacher mapping">
            <Full>
              <SearchSelect
                label="Student"
                value={editId}
                onChange={selectStudentInModal}
                searchPlaceholder="Search student name or admission no…"
                options={students.map((s) => ({ value: s.id, label: `${s.name} · ${s.adm}`, sub: s.parent }))}
              />
            </Full>
            <Full>
              {!therapists.length ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '10px 12px', borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <span className={p.muted}>No teachers created yet. Add a teacher first to allocate.</span>
                  <Button size="sm" block={false} variant="outline" onClick={() => { setEditId(null); go('teachers'); }}>Go to Teachers</Button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {rowsDraft.map((row, idx) => (
                    <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 10, alignItems: 'end' }}>
                      <SearchSelect
                        label={idx === 0 ? 'Therapy' : undefined}
                        value={row.t}
                        onChange={(v) => setRowsDraft((prev) => prev.map((r, i) => (i === idx ? { ...r, t: v } : r)))}
                        options={specialities.filter((s) => s.active !== false).map((t) => ({ value: t.id, label: t.name }))}
                      />
                      <SearchSelect
                        label={idx === 0 ? 'Teacher / Therapist' : undefined}
                        value={row.th}
                        onChange={(v) => setRowsDraft((prev) => prev.map((r, i) => (i === idx ? { ...r, th: v } : r)))}
                        placeholder="Select teacher…"
                        options={therapists.map((t) => ({ value: t.id, label: t.name, sub: t.specialities?.length ? t.specialities.join(', ') : t.speciality }))}
                      />
                      <Button
                        size="sm"
                        block={false}
                        variant="ghost"
                        disabled={rowsDraft.length <= 1}
                        onClick={() => setRowsDraft((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Remove therapy"
                      >
                        <IconTrash size={16} />
                      </Button>
                    </div>
                  ))}
                  <div>
                    <Button
                      size="sm"
                      block={false}
                      variant="outline"
                      onClick={() => setRowsDraft((prev) => [...prev, { t: specialities[0]?.id || 'speech', th: therapists[0]?.id || '' }])}
                    >
                      <IconPlus size={16} /> Add another therapy & teacher
                    </Button>
                  </div>
                </div>
              )}
            </Full>
          </Section>
        )}
      </Modal>
    </>
  );
}
