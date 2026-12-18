import { useState } from 'react';
import { IconCheck } from '@tabler/icons-react';
import { Button, Chip } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import PageHeader from '@shared/web/PageHeader';
import { Section, Full } from '@shared/web/FormGrid';
import { ownerAvailability } from '../../../data/content';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-23', title: 'My Availability', path: 'booking-settings', section: 'Appointments', states: ['default'] };
const ALL_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ALL_SLOTS = ['9:30 am', '10:00 am', '10:30 am', '11:00 am', '11:30 am', '12:00 pm', '12:30 pm', '1:00 pm', '2:00 pm', '2:30 pm', '3:00 pm', '4:00 pm', '4:30 pm'];

export default function A23BookingSettings() {
  const toast = useToast();
  const [days, setDays] = useState(ownerAvailability.days || ALL_DAYS);
  const [slots, setSlots] = useState(ownerAvailability.slots || []);

  const toggleDay = (d) => setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  const toggleSlot = (sl) => setSlots((prev) => (prev.includes(sl) ? prev.filter((x) => x !== sl) : [...prev, sl]));

  return (
    <>
      <PageHeader
        title="My Availability (Manpreet Ma'am)"
        desc="Configure the days and time slots Front Desk can book for OPD & PTM."
        actions={<Button size="sm" block={false} onClick={() => toast(`Saved ${days.length} days and ${slots.length} slots`)}><IconCheck size={16} />Save availability</Button>}
      />
      <div className={s.form}>
        <Section title="Available days">
          <Full>
            <div className={s.chipWrap}>{ALL_DAYS.map((d) => <Chip key={d} active={days.includes(d)} onClick={() => toggleDay(d)}>{d}</Chip>)}</div>
          </Full>
        </Section>
        <Section title="OPD & PTM time slots">
          <Full>
            <div className={s.chipWrap}>{ALL_SLOTS.map((sl) => <Chip key={sl} active={slots.includes(sl)} onClick={() => toggleSlot(sl)}>{sl}</Chip>)}</div>
          </Full>
        </Section>
      </div>
    </>
  );
}
