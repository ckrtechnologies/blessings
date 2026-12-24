import { useEffect, useMemo, useState } from 'react';
import { IconCheck, IconPlus } from '@tabler/icons-react';
import { Button, Chip, Input } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { generateTimeSlots, useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import { Section, Full } from '@shared/web/FormGrid';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-23', title: 'My Availability', path: 'booking-settings', section: 'Appointments', states: ['default'] };
const ALL_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const STEP_OPTIONS = [15, 20, 30, 45, 60].map((m) => ({ value: String(m), label: `${m} min` }));

const format24To12 = (t24 = '') => {
  const [hh, mm] = String(t24).split(':').map(Number);
  if (Number.isNaN(hh) || Number.isNaN(mm)) return '';
  const ap = hh >= 12 ? 'pm' : 'am';
  const h = hh % 12 || 12;
  return `${h}:${String(mm).padStart(2, '0')} ${ap}`;
};

export default function A23BookingSettings() {
  const toast = useToast();
  const { ownerAvailability, updateOwnerAvailability } = useProtoStore();

  const [opdDays, setOpdDays] = useState(ownerAvailability?.opdDays || ALL_DAYS);
  const [opdStart, setOpdStart] = useState(ownerAvailability?.opdStart || '09:00');
  const [opdEnd, setOpdEnd] = useState(ownerAvailability?.opdEnd || '18:00');
  const [opdStep, setOpdStep] = useState(String(ownerAvailability?.opdStep || 30));
  const [opdSlots, setOpdSlots] = useState(ownerAvailability?.opdSlots || generateTimeSlots('09:00', '18:00', 30));
  const [opdCustom, setOpdCustom] = useState('');

  const [ptmDays, setPtmDays] = useState(ownerAvailability?.ptmDays || ALL_DAYS);
  const [ptmStart, setPtmStart] = useState(ownerAvailability?.ptmStart || '09:00');
  const [ptmEnd, setPtmEnd] = useState(ownerAvailability?.ptmEnd || '18:00');
  const [ptmStep, setPtmStep] = useState(String(ownerAvailability?.ptmStep || 30));
  const [ptmSlots, setPtmSlots] = useState(ownerAvailability?.ptmSlots || generateTimeSlots('09:00', '18:00', 30));
  const [ptmCustom, setPtmCustom] = useState('');

  useEffect(() => {
    if (!ownerAvailability) return;
    if (ownerAvailability.opdDays) setOpdDays(ownerAvailability.opdDays);
    if (ownerAvailability.opdStart) setOpdStart(ownerAvailability.opdStart);
    if (ownerAvailability.opdEnd) setOpdEnd(ownerAvailability.opdEnd);
    if (ownerAvailability.opdStep) setOpdStep(String(ownerAvailability.opdStep));
    if (ownerAvailability.opdSlots) setOpdSlots(ownerAvailability.opdSlots);
    if (ownerAvailability.ptmDays) setPtmDays(ownerAvailability.ptmDays);
    if (ownerAvailability.ptmStart) setPtmStart(ownerAvailability.ptmStart);
    if (ownerAvailability.ptmEnd) setPtmEnd(ownerAvailability.ptmEnd);
    if (ownerAvailability.ptmStep) setPtmStep(String(ownerAvailability.ptmStep));
    if (ownerAvailability.ptmSlots) setPtmSlots(ownerAvailability.ptmSlots);
  }, [ownerAvailability]);

  const opdGenerated = useMemo(() => {
    const base = generateTimeSlots(opdStart, opdEnd, Number(opdStep));
    const extras = opdSlots.filter((x) => !base.includes(x));
    return [...base, ...extras];
  }, [opdStart, opdEnd, opdStep, opdSlots]);

  const ptmGenerated = useMemo(() => {
    const base = generateTimeSlots(ptmStart, ptmEnd, Number(ptmStep));
    const extras = ptmSlots.filter((x) => !base.includes(x));
    return [...base, ...extras];
  }, [ptmStart, ptmEnd, ptmStep, ptmSlots]);

  const toggle = (setter, val) => setter((prev) => (prev.includes(val) ? prev.filter((x) => x !== val) : [...prev, val]));

  const regenOpd = (nextStart = opdStart, nextEnd = opdEnd, nextStep = opdStep) => {
    setOpdSlots(generateTimeSlots(nextStart, nextEnd, Number(nextStep)));
  };

  const regenPtm = (nextStart = ptmStart, nextEnd = ptmEnd, nextStep = ptmStep) => {
    setPtmSlots(generateTimeSlots(nextStart, nextEnd, Number(nextStep)));
  };

  const addCustomSlot = (val24, setter, clear) => {
    const label = format24To12(val24);
    if (!label) return;
    setter((prev) => (prev.includes(label) ? prev : [...prev, label]));
    clear('');
  };

  const save = () => {
    const mergedDays = [...new Set([...opdDays, ...ptmDays])];
    const mergedSlots = [...new Set([...opdSlots, ...ptmSlots])];
    updateOwnerAvailability({
      days: mergedDays,
      slots: mergedSlots,
      opdDays,
      opdStart,
      opdEnd,
      opdStep: Number(opdStep) || 30,
      opdSlots,
      ptmDays,
      ptmStart,
      ptmEnd,
      ptmStep: Number(ptmStep) || 30,
      ptmSlots,
    });
    toast(`Saved OPD (${opdSlots.length} slots) & PTM (${ptmSlots.length} slots)`);
  };

  return (
    <>
      <PageHeader
        title="My Availability (Manpreet Ma'am)"
        desc="Dynamic OPD & PTM schedules (9:00 AM – 6:00 PM default) — single source of truth across Front Desk, Guest OPD, and Parent App PTM."
        actions={<Button size="sm" block={false} onClick={save}><IconCheck size={16} />Save availability</Button>}
      />
      <div className={s.form}>
        <Section title="OPD Availability (New Families & Guest App)" desc="Set start/end time & slot duration, then click any slot to toggle it on/off.">
          <Full>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 6 }}>OPD Days</div>
            <div className={s.chipWrap}>{ALL_DAYS.map((d) => <Chip key={`opd-d-${d}`} active={opdDays.includes(d)} onClick={() => toggle(setOpdDays, d)}>{d}</Chip>)}</div>
          </Full>
          <Input label="OPD Start time" type="time" value={opdStart} onChange={(e) => { setOpdStart(e.target.value); regenOpd(e.target.value, opdEnd, opdStep); }} />
          <Input label="OPD End time" type="time" value={opdEnd} onChange={(e) => { setOpdEnd(e.target.value); regenOpd(opdStart, e.target.value, opdStep); }} />
          <SearchSelect label="Slot duration" value={opdStep} onChange={(v) => { setOpdStep(v); regenOpd(opdStart, opdEnd, v); }} options={STEP_OPTIONS} />
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
            <Input label="Add custom slot" type="time" value={opdCustom} onChange={(e) => setOpdCustom(e.target.value)} />
            <Button size="sm" block={false} variant="outline" disabled={!opdCustom} onClick={() => addCustomSlot(opdCustom, setOpdSlots, setOpdCustom)}><IconPlus size={14} />Add</Button>
          </div>
          <Full>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#475569' }}>OPD Time Slots ({opdSlots.length} active)</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <Button size="sm" block={false} variant="ghost" onClick={() => setOpdSlots(opdGenerated)}>Select all</Button>
                <Button size="sm" block={false} variant="ghost" onClick={() => setOpdSlots([])}>Clear</Button>
              </div>
            </div>
            <div className={s.chipWrap}>{opdGenerated.map((sl) => <Chip key={`opd-s-${sl}`} active={opdSlots.includes(sl)} onClick={() => toggle(setOpdSlots, sl)}>{sl}</Chip>)}</div>
          </Full>
        </Section>

        <Section title="PTM Availability (Registered Parents)" desc="Set start/end time & slot duration, then click any slot to toggle it on/off.">
          <Full>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 6 }}>PTM Days</div>
            <div className={s.chipWrap}>{ALL_DAYS.map((d) => <Chip key={`ptm-d-${d}`} active={ptmDays.includes(d)} onClick={() => toggle(setPtmDays, d)}>{d}</Chip>)}</div>
          </Full>
          <Input label="PTM Start time" type="time" value={ptmStart} onChange={(e) => { setPtmStart(e.target.value); regenPtm(e.target.value, ptmEnd, ptmStep); }} />
          <Input label="PTM End time" type="time" value={ptmEnd} onChange={(e) => { setPtmEnd(e.target.value); regenPtm(ptmStart, e.target.value, ptmStep); }} />
          <SearchSelect label="Slot duration" value={ptmStep} onChange={(v) => { setPtmStep(v); regenPtm(ptmStart, ptmEnd, v); }} options={STEP_OPTIONS} />
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
            <Input label="Add custom slot" type="time" value={ptmCustom} onChange={(e) => setPtmCustom(e.target.value)} />
            <Button size="sm" block={false} variant="outline" disabled={!ptmCustom} onClick={() => addCustomSlot(ptmCustom, setPtmSlots, setPtmCustom)}><IconPlus size={14} />Add</Button>
          </div>
          <Full>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#475569' }}>PTM Time Slots ({ptmSlots.length} active)</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <Button size="sm" block={false} variant="ghost" onClick={() => setPtmSlots(ptmGenerated)}>Select all</Button>
                <Button size="sm" block={false} variant="ghost" onClick={() => setPtmSlots([])}>Clear</Button>
              </div>
            </div>
            <div className={s.chipWrap}>{ptmGenerated.map((sl) => <Chip key={`ptm-s-${sl}`} active={ptmSlots.includes(sl)} onClick={() => toggle(setPtmSlots, sl)}>{sl}</Chip>)}</div>
          </Full>
        </Section>
      </div>
    </>
  );
}
