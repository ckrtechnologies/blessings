import { useMemo, useState } from 'react';
import { IconChevronLeft, IconChevronRight, IconCheck } from '@tabler/icons-react';
import { Button } from '@shared/ui';
import { formatDate } from '@shared/utils/format';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import { toMin } from '../../data/content';
import s from '../desk.module.css';

const DAYN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const TODAY_ISO = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

const fmtRange = (start, mins = 30) => {
  const st = toMin(start);
  const en = st + mins;
  const f = (m) => {
    let h = Math.floor(m / 60);
    const min = m % 60;
    const ap = h >= 12 ? 'pm' : 'am';
    h = h % 12 || 12;
    return `${h}:${String(min).padStart(2, '0')} ${ap}`;
  };
  return `${start.replace(/ (am|pm)/, '')} – ${f(en)}`;
};

const toIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseIso = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const addDays = (iso, n) => {
  const d = parseIso(iso);
  d.setDate(d.getDate() + n);
  return toIso(d);
};
const mondayOf = (iso) => {
  const d = parseIso(iso);
  const dow = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dow);
  return toIso(d);
};

export default function OwnerSlotPicker({ appointments, value, onChange }) {
  const { ownerAvailability, holidays } = useProtoStore();
  const [anchor, setAnchor] = useState(() => mondayOf(value?.date || TODAY_ISO));
  const weekDates = useMemo(() => Array.from({ length: 6 }, (_, i) => addDays(anchor, i)), [anchor]);
  const isHoliday = (d) => (holidays || []).some((h) => h.date === d);

  return (
    <div style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className={s.calBar}>
        <div className={s.calNav}>
          <Button size="sm" block={false} variant="outline" onClick={() => setAnchor(addDays(anchor, -7))} aria-label="Previous week"><IconChevronLeft size={16} /></Button>
          <Button size="sm" block={false} variant="outline" onClick={() => setAnchor(mondayOf(TODAY_ISO))}>Today</Button>
          <Button size="sm" block={false} variant="outline" onClick={() => setAnchor(addDays(anchor, 7))} aria-label="Next week"><IconChevronRight size={16} /></Button>
          <span className={s.calTitle}>{formatDate(weekDates[0]).slice(0, 6)} – {formatDate(weekDates[5])}</span>
        </div>
        {value?.date && value?.time && (
          <span className={s.ro}><IconCheck size={14} /> Selected: {formatDate(value.date)} · {value.time}</span>
        )}
      </div>

      <div className={s.ttWrap}>
        <div className={s.ttGrid}>
          <div className={s.ttCorner}>Time</div>
          {weekDates.map((d, i) => {
            const works = (ownerAvailability?.days || DAYN).includes(DAYN[i]) && !(ownerAvailability?.blocked || []).includes(d) && !isHoliday(d);
            return (
              <div key={d} className={[s.ttDayHead, d === TODAY_ISO ? s.ttDayOn : ''].join(' ')}>
                <b>{DAYN[i]} · {formatDate(d).slice(0, 6)}</b>
                <small>{works ? "Manpreet Ma'am" : 'Unavailable'}</small>
              </div>
            );
          })}

          {(ownerAvailability?.slots || []).map((slot) => (
            <>
              <div key={`pt-${slot}`} className={s.ttTime}>{fmtRange(slot, ownerAvailability?.mins || 30)}</div>
              {weekDates.map((d, i) => {
                const works = (ownerAvailability?.days || DAYN).includes(DAYN[i]) && !(ownerAvailability?.blocked || []).includes(d) && !isHoliday(d);
                const hit = appointments.find((a) => a.date === d && a.time === slot && !['Cancelled', 'No-show'].includes(a.status));
                const picked = value?.date === d && value?.time === slot;
                return (
                  <div key={`p-${d}-${slot}`} className={[s.ttCell, !works ? s.ttCellOff : ''].join(' ')} style={{ minHeight: 54 }}>
                    {hit ? (
                      <span className={s.apptX} style={{ padding: '4px 6px', borderRadius: 6, fontSize: 11 }}>
                        <b>Booked</b> · {hit.e?.child || hit.enquiry}
                      </span>
                    ) : works ? (
                      <button
                        type="button"
                        className={picked ? s.appt : s.ttAdd}
                        style={picked ? { flex: 1, justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 4, border: '2px solid var(--color-action-primary)' } : undefined}
                        onClick={() => onChange({ date: d, time: slot })}
                      >
                        {picked ? <><IconCheck size={14} /> Selected</> : 'Free'}
                      </button>
                    ) : (
                      <span className={s.ttOffTxt}>—</span>
                    )}
                  </div>
                );
              })}
            </>
          ))}
        </div>
      </div>
    </div>
  );
}
