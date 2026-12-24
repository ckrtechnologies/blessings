// A-23 Dynamic Availability — matches prototype/admin-panel/features/appointments/screens/A23BookingSettings.jsx
import { useEffect, useState } from 'react';
import { IconCheck } from '@tabler/icons-react';
import { Button } from '../../../shared/ui/index.js';
import { useGetAvailabilityQuery, useUpdateAvailabilityMutation } from '../api.js';

const WEEKDAYS = [
  { id: 1, label: 'Mon' },
  { id: 2, label: 'Tue' },
  { id: 3, label: 'Wed' },
  { id: 4, label: 'Thu' },
  { id: 5, label: 'Fri' },
  { id: 6, label: 'Sat' },
];

const SLOTS_9_TO_6 = [];
for (let m = 9 * 60; m < 18 * 60; m += 30) {
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  SLOTS_9_TO_6.push(`${hh}:${mm}`);
}

function format12(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  const ap = h >= 12 ? 'pm' : 'am';
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${ap}`;
}

function AvailabilityCard({ title, desc, kind, initial, onSave, saving }) {
  const [weekdays, setWeekdays] = useState([1, 2, 3, 4, 5, 6]);
  const [slots, setSlots] = useState([]);

  useEffect(() => {
    if (initial) {
      setWeekdays(initial.weekdays?.length ? initial.weekdays : [1, 2, 3, 4, 5, 6]);
      setSlots(initial.slots || []);
    }
  }, [initial]);

  const toggle = (list, setList, val) =>
    setList(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);

  return (
    <section
      style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: 18,
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 16 }}>{title}</h3>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{desc}</div>
        </div>
        <Button
          loading={saving}
          onClick={() => onSave({ kind, weekdays, slots })}
          disabled={weekdays.length === 0 || slots.length === 0}
        >
          <IconCheck size={16} /> Save {kind.toUpperCase()}
        </Button>
      </div>

      <div>
        <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8 }}>
          Available Days
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {WEEKDAYS.map((d) => (
            <Button
              key={d.id}
              variant={weekdays.includes(d.id) ? 'primary' : 'secondary'}
              onClick={() => toggle(weekdays, setWeekdays, d.id)}
            >
              {d.label}
            </Button>
          ))}
        </div>
      </div>

      <div>
        <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8 }}>
          Time Slots (9:00 AM – 6:00 PM)
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {SLOTS_9_TO_6.map((slot) => (
            <Button
              key={slot}
              variant={slots.includes(slot) ? 'primary' : 'secondary'}
              onClick={() => toggle(slots, setSlots, slot)}
            >
              {format12(slot)}
            </Button>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function A23BookingSettings() {
  const { data, isLoading } = useGetAvailabilityQuery();
  const [updateAvailability, { isLoading: saving }] = useUpdateAvailabilityMutation();
  const [msg, setMsg] = useState('');

  const handleSave = async (payload) => {
    setMsg('');
    await updateAvailability(payload).unwrap();
    setMsg(`${payload.kind.toUpperCase()} availability saved — synced live across Front Desk & Apps.`);
  };

  if (isLoading) return <div style={{ padding: 24 }}>Loading availability…</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {msg && (
        <div style={{ background: 'var(--success-bg)', color: 'var(--success)', padding: 12, borderRadius: 8, fontWeight: 600 }}>
          {msg}
        </div>
      )}

      <AvailabilityCard
        title="OPD Availability (New Families & Guest App)"
        desc="Single source of truth for Front Desk and Guest App OPD bookings."
        kind="opd"
        initial={data?.data?.opd}
        onSave={handleSave}
        saving={saving}
      />

      <AvailabilityCard
        title="PTM Availability (Registered Parents)"
        desc="Separate slot controls for Parent App PTM bookings."
        kind="ptm"
        initial={data?.data?.ptm}
        onSave={handleSave}
        saving={saving}
      />
    </div>
  );
}
