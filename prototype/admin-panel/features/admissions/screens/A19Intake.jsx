import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { IconArrowLeft, IconCheck } from '@tabler/icons-react';
import { Button, Chip, Input } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import { Section, Full } from '@shared/web/FormGrid';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import { INTAKE_CONDITIONS } from '../../../data/content';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-19', title: 'Intake Questionnaire', path: 'intake', section: 'Students', navId: 'A-03', states: ['default'] };

export default function A19Intake() {
  const { '*': id } = useParams();
  const go = useGo();
  const toast = useToast();
  const { enquiries, intakes, saveIntake } = useProtoStore();
  const enq = useMemo(() => enquiries.find((e) => e.id === id) || enquiries[0], [enquiries, id]);
  const saved = enq ? (intakes[enq.id] || {}) : {};

  const [form, setForm] = useState(() => ({
    name: saved.name || enq?.child || '',
    age: saved.age || String(enq?.age || 4),
    gender: saved.gender || 'Boy',
    place: saved.place || 'Karnal',
    diagnosis: saved.diagnosis || enq?.concern || 'Speech delay',
    fatherName: saved.fatherName || '',
    fatherPhone: saved.fatherPhone || '',
    motherName: saved.motherName || enq?.parent || '',
    motherPhone: saved.motherPhone || (enq?.phone || '').replace('+91 ', ''),
    conditions: saved.conditions || [],
    medicines: saved.medicines || 'None',
    notes: saved.notes || '',
  }));

  if (!enq) return <PageHeader crumbs={['Enquiries']} title="No enquiries logged yet" desc="Log an enquiry first to capture an intake questionnaire." actions={<Button size="sm" block={false} variant="outline" onClick={() => go('enquiries')}><IconArrowLeft size={16} />Back</Button>} />;

  const toggleCond = (c) => setForm((f) => ({
    ...f,
    conditions: f.conditions.includes(c) ? f.conditions.filter((x) => x !== c) : [...f.conditions, c],
  }));

  const save = () => {
    saveIntake(enq.id, form);
    toast(`Intake questionnaire saved for ${form.name || enq.child}`);
    go('enquiries');
  };

  return (
    <>
      <PageHeader
        crumbs={['Enquiries', enq.child, 'Intake']}
        title={`Intake Questionnaire · ${enq.child}`}
        desc="Parent-submitted / clinic intake details (visible to Owner and assigned therapists)."
        actions={<Button size="sm" block={false} variant="outline" onClick={() => go('enquiries')}><IconArrowLeft size={16} />Back</Button>}
      />
      <div className={s.form}>
        <Section title="Child & parent details">
          <Input label="Child name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          <Input label="Age (yrs)" type="number" value={form.age} onChange={(e) => setForm((f) => ({ ...f, age: e.target.value }))} />
          <SearchSelect label="Gender" value={form.gender} onChange={(v) => setForm((f) => ({ ...f, gender: v }))} options={['Boy', 'Girl', 'Other'].map((g) => ({ value: g, label: g }))} />
          <Input label="Concern / Diagnosis" value={form.diagnosis} onChange={(e) => setForm((f) => ({ ...f, diagnosis: e.target.value }))} />
          <Input label="Mother's name" value={form.motherName} onChange={(e) => setForm((f) => ({ ...f, motherName: e.target.value }))} />
          <Input label="Mother's mobile" prefix="+91" value={form.motherPhone} onChange={(e) => setForm((f) => ({ ...f, motherPhone: e.target.value }))} />
          <Input label="Father's name" value={form.fatherName} onChange={(e) => setForm((f) => ({ ...f, fatherName: e.target.value }))} />
          <Input label="Father's mobile" prefix="+91" value={form.fatherPhone} onChange={(e) => setForm((f) => ({ ...f, fatherPhone: e.target.value }))} />
        </Section>
        <Section title="Health & conditions">
          <Full><div className={s.chipWrap}>{INTAKE_CONDITIONS.map((c) => <Chip key={c} active={form.conditions.includes(c)} onClick={() => toggleCond(c)}>{c}</Chip>)}</div></Full>
          <Input label="Current medicines" value={form.medicines} onChange={(e) => setForm((f) => ({ ...f, medicines: e.target.value }))} />
          <Full><Input label="Additional notes" value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} /></Full>
        </Section>
        <div className={s.btnRow} style={{ justifyContent: 'flex-end', marginTop: 8 }}>
          <Button size="sm" block={false} variant="outline" onClick={() => go('enquiries')}>Cancel</Button>
          <Button size="sm" block={false} onClick={save}><IconCheck size={16} />Save intake</Button>
        </div>
      </div>
    </>
  );
}
