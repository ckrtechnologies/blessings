import { useEffect, useState } from 'react';
import { IconCheck } from '@tabler/icons-react';
import { Button, Chip, StateView } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import { OwnerAvailabilitySchema } from '@validation/schemas';
import { validateWithZod } from '@validation/validate';
import { useGetOwnerAvailabilityQuery, useUpdateOwnerAvailabilityMutation } from '../../../store/adminApi';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-23', title: 'Owner Availability', path: 'booking-settings', section: 'Calendars', states: ['default', 'loading', 'error'] };

const DAYS = [
  [1, 'Mon'],
  [2, 'Tue'],
  [3, 'Wed'],
  [4, 'Thu'],
  [5, 'Fri'],
  [6, 'Sat'],
];

const SLOTS = [
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
  '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
];

function KindEditor({ kind, title, subtitle, initialRows, onSave, saving }) {
  const toast = useToast();
  const [weekdays, setWeekdays] = useState([1, 2, 3, 4, 5, 6]);
  const [slots, setSlots] = useState(['10:00', '10:30', '11:00', '11:30', '16:00', '16:30']);

  useEffect(() => {
    if (!initialRows || initialRows.length === 0) return;
    const daysSet = new Set();
    const slotsSet = new Set();
    for (const r of initialRows) {
      if (r.weekday) daysSet.add(Number(r.weekday));
      if (r.startAt) slotsSet.add(String(r.startAt).slice(0, 5));
    }
    if (daysSet.size) setWeekdays(Array.from(daysSet).sort((a, b) => a - b));
    if (slotsSet.size) setSlots(Array.from(slotsSet).sort());
  }, [initialRows]);

  const toggleDay = (d) => setWeekdays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort((a, b) => a - b)));
  const toggleSlot = (t) => setSlots((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t].sort()));

  const submit = () => {
    const v = validateWithZod(OwnerAvailabilitySchema, { kind, weekdays, slots });
    if (!v.ok) {
      toast.error(v.firstError || 'Select weekdays and slots');
      return;
    }
    onSave(v.data);
  };

  return (
    <div className={s.panel} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <h3 className={s.pTitle}>
        <span>{title}</span>
        <span className={s.muted} style={{ fontSize: 12 }}>{subtitle}</span>
      </h3>

      <div>
        <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6, color: 'var(--color-text-secondary)' }}>Active Days</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {DAYS.map(([val, lbl]) => (
            <Chip key={val} active={weekdays.includes(val)} onClick={() => toggleDay(val)}>{lbl}</Chip>
          ))}
        </div>
      </div>

      <div>
        <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6, color: 'var(--color-text-secondary)' }}>Time Slots ({slots.length} selected)</div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {SLOTS.map((t) => (
            <Chip key={t} active={slots.includes(t)} onClick={() => toggleSlot(t)}>{t}</Chip>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Button size="sm" block={false} loading={saving} disabled={saving} onClick={submit}>
          <IconCheck size={15} />Save {kind.toUpperCase()} Availability
        </Button>
      </div>
    </div>
  );
}

export default function A23BookingSettings() {
  const toast = useToast();
  const avQ = useGetOwnerAvailabilityQuery();
  const [updateAv, { isLoading: saving }] = useUpdateOwnerAvailabilityMutation();

  const rows = Array.isArray(avQ.data) ? avQ.data : avQ.data?.items || avQ.data?.slots || [];
  const opdRows = rows.filter((r) => r.kind === 'opd');
  const ptmRows = rows.filter((r) => r.kind === 'ptm');

  const handleSave = async (payload) => {
    try {
      await updateAv(payload).unwrap();
      toast(`Saved ${payload.kind.toUpperCase()} availability`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to update availability'));
    }
  };

  return (
    <StateView q={avQ} rows={6}>
      {() => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, overflowY: 'auto', flex: '1 1 0%', minHeight: 0 }}>
          <KindEditor
            kind="opd"
            title="OPD Availability (New Families)"
            subtitle="Front desk & guests see these slots"
            initialRows={opdRows}
            onSave={handleSave}
            saving={saving}
          />
          <KindEditor
            kind="ptm"
            title="PTM Availability (Existing Parents)"
            subtitle="Parents & front desk book PTM from these slots"
            initialRows={ptmRows}
            onSave={handleSave}
            saving={saving}
          />
        </div>
      )}
    </StateView>
  );
}
