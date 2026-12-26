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

function KindEditor({ kind, title, subtitle, initialBucket, onSave, saving }) {
  const toast = useToast();
  const [weekdays, setWeekdays] = useState([1, 2, 3, 4, 5, 6]);
  const [slots, setSlots] = useState(['10:00', '10:30', '11:00', '11:30', '16:00', '16:30']);
  const [errMsg, setErrMsg] = useState('');

  useEffect(() => {
    if (!initialBucket) return;
    if (Array.isArray(initialBucket.weekdays) && initialBucket.weekdays.length > 0) {
      setWeekdays([...initialBucket.weekdays].map(Number).sort((a, b) => a - b));
    }
    if (Array.isArray(initialBucket.slots) && initialBucket.slots.length > 0) {
      setSlots([...initialBucket.slots].map((t) => String(t).slice(0, 5)).sort());
    }
  }, [initialBucket]);

  const toggleDay = (d) => {
    setErrMsg('');
    setWeekdays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort((a, b) => a - b)));
  };
  const toggleSlot = (t) => {
    setErrMsg('');
    setSlots((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t].sort()));
  };

  const submit = async () => {
    setErrMsg('');
    const v = validateWithZod(OwnerAvailabilitySchema, { kind, weekdays, slots });
    if (!v.ok) {
      const msg = v.firstError || 'Select at least one weekday and one slot';
      setErrMsg(msg);
      toast.error(msg);
      return;
    }
    try {
      await onSave(v.data);
    } catch (err) {
      setErrMsg(getApiErrorMessage(err, 'Unable to update availability'));
    }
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

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 12 }}>
        {errMsg && (
          <span style={{ color: 'var(--color-error)', fontSize: 13, fontWeight: 600, marginRight: 'auto' }}>
            {errMsg}
          </span>
        )}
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

  const avail = avQ.data || {};

  const handleSave = async (payload) => {
    try {
      await updateAv(payload).unwrap();
      toast(`Saved ${payload.kind.toUpperCase()} availability`);
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to update availability');
      toast.error(msg);
      throw err;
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
            initialBucket={avail.opd}
            onSave={handleSave}
            saving={saving}
          />
          <KindEditor
            kind="ptm"
            title="PTM Availability (Existing Parents)"
            subtitle="Parents & front desk book PTM from these slots"
            initialBucket={avail.ptm}
            onSave={handleSave}
            saving={saving}
          />
        </div>
      )}
    </StateView>
  );
}
