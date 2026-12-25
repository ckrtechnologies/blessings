import { useState } from 'react';
import { IconLayoutGrid, IconList, IconSearch, IconUserPlus } from '@tabler/icons-react';
import { Avatar, Badge, Button, Chip, Input, Modal, Segmented } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import { Section } from '@shared/web/FormGrid';
import { therapyTypes, therapyName } from '../../../data/content';
import useGo from '../../../hooks/useGo';
import d from '../../desk.module.css';
import p from '@shared/web/page.module.css';

export const meta = { id: 'FD-02', title: 'Students (Search)', path: 'students', section: 'Students', states: ['default', 'loading', 'empty', 'error'] };
const DEFAULT_ADM = { name: '', age: '4', concern: 'Speech delay', parent: '', relation: 'Mother', phone: '', area: 'Model Town', hours: '1', therapy: 'st', therapistId: 'th1' };

export default function FD02Students() {
  const go = useGo();
  const toast = useToast();
  const { students, therapists, specialities: therapyTypes, admitStudent } = useProtoStore();
  const therapyName = (id) => therapyTypes.find((t) => t.id === id)?.name || id || '—';
  const therapistById = (id) => (id ? therapists.find((t) => t.id === id) : null) || { id, name: 'Unassigned' };
  const [st, setSt] = useState('Active');
  const [term, setTerm] = useState('');
  const [viewMode, setViewMode] = useState('columns');
  const [admitOpen, setAdmitOpen] = useState(false);
  const [form, setForm] = useState(DEFAULT_ADM);

  const q = useMockQuery(() => students, [students]);
  const rows = (q.data || []).filter((x) => {
    if (st !== 'All' && x.status !== st) return false;
    if (!(x.name + x.adm + x.parent + x.phone).toLowerCase().includes(term.toLowerCase())) return false;
    return true;
  });
  const setField = (k) => (e) => setForm((prev) => ({ ...prev, [k]: e.target.value }));

  const saveAdmission = async () => {
    if (!form.name.trim() || !form.parent.trim() || !form.phone.trim()) return;
    try {
      const code = await admitStudent(form);
      setAdmitOpen(false);
      setForm(DEFAULT_ADM);
      toast(`Admitted ${form.name} as ${code} · ready to schedule sessions`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to admit student'));
    }
  };

  const cols = [
    { key: 'sno', label: 'S.No', sort: false, render: (_x, idx) => idx + 1 },
    { key: 'name', label: 'Student', sortValue: (x) => x.name, render: (x) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Avatar id={x.avatar || x.id} name={x.name} size="xs" /><span><b>{x.name}</b> <span className={p.muted}>· {x.age}y</span></span></span> },
    { key: 'parent', label: 'Parent', render: (x) => x.parent || '—' },
    { key: 'therapies', label: 'Therapy · Teacher', sort: false, render: (x) => (x.therapies || []).map((t) => `${t.therapyName || therapyName(t.t)} · ${t.therapistName || therapistById(t.th).name}`).join(', ') || '—' },
    { key: 'hours', label: 'Plan', num: true, render: (x) => `${x.hours} hrs/day` },
    { key: 'since', label: 'Admitted', render: (x) => (x.since ? formatDate(x.since) : '—') },
    { key: 'status', label: 'Status', render: (x) => <Badge>{x.status}</Badge> },
    { key: 'act', label: 'Actions', num: true, sort: false, render: (x) => <button type="button" className={[p.tblBtn, p.tblBtnPri].join(' ')} onClick={(ev) => { ev.stopPropagation(); go(`student/${x.id}`); }}>Student 360</button> },
  ];

  const exportHeaders = ['Admission No', 'Student', 'Age', 'Parent', 'Phone', 'Therapies', 'Plan (hrs/day)', 'Admitted On', 'Status'];
  const exportRows = rows.map((x) => [x.adm, x.name, x.age, x.parent, x.phone, (x.therapies || []).map((t) => `${t.therapyName || therapyName(t.t)} (${t.therapistName || therapistById(t.th).name})`).join(', '), x.hours, x.since, x.status]);
  const onExcel = () => { exportExcel('blessings-students.csv', exportHeaders, exportRows); toast(`Exported ${rows.length} students to Excel (CSV)`); };
  const onPdf = () => { if (!exportPdf('Students', exportHeaders, exportRows)) toast('Allow popups to export PDF'); };
  const activeFilters = (st !== 'Active' ? 1 : 0) + (term ? 1 : 0);

  return (
    <>
      <PageHeader
        title="Students"
        desc="Admit new students from Front Desk or click a row for Student 360."
        actions={
          <span className={p.btnRow}>
            <Segmented
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'list', label: <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><IconList size={15} />List</span> },
                { value: 'columns', label: <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><IconLayoutGrid size={15} />Columns</span> },
              ]}
            />
            <Button size="sm" block={false} onClick={() => go('admission')}><IconUserPlus size={18} />Admit student</Button>
          </span>
        }
      />
      {viewMode === 'list' ? (
        <DataTable
          q={q}
          columns={cols}
          rows={rows}
          onRow={(x) => go(`student/${x.id}`)}
          empty="No students found"
          onExportCsv={onExcel}
          onExportPdf={onPdf}
          activeFilterCount={activeFilters}
          toolbar={<>
            <label className={p.search}><IconSearch size={18} /><input placeholder="Name, mobile or admission no." value={term} onChange={(e) => setTerm(e.target.value)} /></label>
            {['Active', 'Paused', 'Inactive', 'All'].map((x) => <Chip key={x} active={st === x} onClick={() => setSt(x)}>{x}</Chip>)}
          </>}
        />
      ) : (
        <div className={d.colCardWrap}>
          <div className={d.colToolbar}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <label className={p.search}><IconSearch size={18} /><input placeholder="Name, mobile or admission no." value={term} onChange={(e) => setTerm(e.target.value)} /></label>
              {['Active', 'Paused', 'Inactive', 'All'].map((x) => <Chip key={x} active={st === x} onClick={() => setSt(x)}>{x}</Chip>)}
            </div>
            <span className={p.muted}>{rows.length} student{rows.length === 1 ? '' : 's'}</span>
          </div>
          <div className={d.colScroll}>
            {rows.length ? (
              <div className={d.fiveGrid}>
                {rows.map((x) => {
                  const first = x.therapies?.[0];
                  const tName = first ? (first.therapyName || therapyName(first.t)) : '';
                  const thName = first ? (first.therapistName || therapistById(first.th).name) : '';
                  const extra = (x.therapies?.length || 0) > 1 ? ` +${x.therapies.length - 1}` : '';
                  return (
                    <button key={x.id} type="button" className={d.personCard} onClick={() => go(`student/${x.id}`)}>
                      <Avatar id={x.avatar || x.id} name={x.name} size="xl" />
                      <b>{x.name}</b>
                      <small>{x.age} yrs</small>
                      <small>{tName ? `${tName}${extra}` : 'No therapy assigned'}</small>
                      <small>{thName || 'No teacher assigned'}</small>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className={p.muted} style={{ padding: 24, textAlign: 'center' }}>No students found.</div>
            )}
          </div>
        </div>
      )}

      <Modal open={admitOpen} onClose={() => setAdmitOpen(false)} title="Admit new student" width="lg" footer={<><Button size="sm" block={false} variant="outline" onClick={() => setAdmitOpen(false)}>Cancel</Button><Button size="sm" block={false} disabled={!form.name.trim() || !form.parent.trim() || !form.phone.trim()} onClick={saveAdmission}>Confirm admission</Button></>}>
        <Section title="Child & parent">
          <Input label="Child's name *" value={form.name} onChange={setField('name')} placeholder="e.g. Aarav Verma" />
          <Input label="Age *" type="number" value={form.age} onChange={setField('age')} />
          <Input label="Parent's name *" value={form.parent} onChange={setField('parent')} placeholder="e.g. Neha Verma" />
          <Input label="Relation" as="select" value={form.relation} onChange={setField('relation')}><option>Mother</option><option>Father</option><option>Guardian</option></Input>
          <Input label="Mobile (Parent App login) *" prefix="+91" value={form.phone} onChange={setField('phone')} placeholder="98120 11223" />
          <Input label="Area" value={form.area} onChange={setField('area')} />
          <Input label="Concern" as="select" value={form.concern} onChange={setField('concern')}><option>Speech delay</option><option>Attention difficulty</option><option>Learning difficulty</option><option>Developmental delay</option><option>Sensory needs</option><option>Other</option></Input>
        </Section>
        <Section title="Therapy plan">
          <Input label="Primary therapy" as="select" value={form.therapy} onChange={setField('therapy')}>{therapyTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Input>
          <Input label="Assigned therapist" as="select" value={form.therapistId} onChange={setField('therapistId')}>{therapists.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Input>
          <Input label="Hours per day" as="select" value={form.hours} onChange={setField('hours')}>{['1', '1.5', '2', '2.5', '3', '4', '5', '6'].map((h) => <option key={h} value={h}>{h} hrs/day</option>)}</Input>
        </Section>
      </Modal>
    </>
  );
}
