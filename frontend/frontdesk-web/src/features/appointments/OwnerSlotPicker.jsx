import { useMemo, useState } from 'react';
import { IconChevronLeft, IconChevronRight, IconCheck } from '@tabler/icons-react';
import { Button } from '@shared/ui';
import { formatDate } from '@shared/utils/format';
import { useGetOwnerSlotsQuery } from '../deskApi';
import s from '../desk.module.css';

const toIso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const parseIso = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const addDays = (iso, n) => {
  const d = parseIso(iso);
  d.setDate(d.getDate() + n);
  return toIso(d);
};

const formatTime12 = (hhmm) => {
  const [h0, m] = (hhmm || '10:00').split(':').map(Number);
  const ap = h0 >= 12 ? 'pm' : 'am';
  const h = h0 % 12 || 12;
  return `${h}:${String(m).padStart(2, '0')} ${ap}`;
};

export default function OwnerSlotPicker({ value, onChange, kind = 'opd' }) {
  const todayIso = useMemo(() => toIso(new Date()), []);
  const [pickedDate, setPickedDate] = useState(() => (value?.date ? value.date : todayIso));

  const { data: slotsData, isFetching } = useGetOwnerSlotsQuery({ date: pickedDate, kind });

  const daysStrip = useMemo(() => {
    const out = [];
    for (let i = 0; i < 6; i++) {
      const iso = addDays(pickedDate, i - 1);
      if (iso < todayIso) continue;
      const d = parseIso(iso);
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      out.push({ iso, day: dayNames[d.getDay()], dom: d.getDate() });
    }
    if (out.length === 0) {
      out.push({ iso: todayIso, day: 'Today', dom: parseIso(todayIso).getDate() });
    }
    return out;
  }, [pickedDate, todayIso]);

  const slots = useMemo(() => {
    const raw = slotsData?.slots || slotsData?.items || [];
    return raw.map((sl) => ({
      hhmm: sl.slotTime || sl.time || sl.startAt || sl,
      available: sl.available !== false,
      label: formatTime12(sl.slotTime || sl.time || sl.startAt || sl),
    }));
  }, [slotsData]);

  return (
    <div className={s.slotBox}>
      <div className={s.slotHead}>
        <div>
          <b>Manpreet Ma&apos;am&apos;s {kind.toUpperCase()} Slots</b>
          <small>{formatDate(pickedDate)}</small>
        </div>
        <div className={s.calNav}>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setPickedDate((d) => addDays(d, -1))}
            disabled={pickedDate <= todayIso}
          >
            <IconChevronLeft size={16} />
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setPickedDate(todayIso)}>
            Today
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setPickedDate((d) => addDays(d, 1))}>
            <IconChevronRight size={16} />
          </Button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
        {daysStrip.map((d) => {
          const active = d.iso === pickedDate;
          return (
            <button
              key={d.iso}
              type="button"
              onClick={() => setPickedDate(d.iso)}
              style={{
                padding: '6px 10px',
                borderRadius: 8,
                border: `1px solid ${active ? 'var(--color-action-primary)' : 'var(--color-border)'}`,
                background: active ? 'var(--color-bg-brand-soft)' : 'var(--color-bg-surface)',
                color: active ? 'var(--color-text-brand)' : 'var(--color-text-primary)',
                fontWeight: 700,
                fontSize: 12,
                cursor: 'pointer',
              }}
            >
              {d.day} {d.dom}
            </button>
          );
        })}
      </div>

      {isFetching ? (
        <div style={{ fontSize: 12, color: 'var(--color-text-muted)', padding: '8px 0' }}>
          Loading available slots…
        </div>
      ) : slots.length === 0 ? (
        <div style={{ fontSize: 12, color: 'var(--color-text-muted)', padding: '8px 0' }}>
          No {kind.toUpperCase()} slots configured for {formatDate(pickedDate)}.
        </div>
      ) : (
        <div className={s.slotGrid}>
          {slots.map((sl) => {
            const selected = value?.date === pickedDate && value?.hhmm === sl.hhmm;
            return (
              <button
                key={sl.hhmm}
                type="button"
                disabled={!sl.available}
                onClick={() => onChange({ date: pickedDate, hhmm: sl.hhmm, label: sl.label })}
                className={[s.slotBtn, selected ? s.slotPicked : '', !sl.available ? s.slotBusy : ''].join(' ')}
              >
                <span>{sl.label}</span>
                {selected ? <IconCheck size={14} /> : !sl.available ? <small>Booked</small> : null}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
