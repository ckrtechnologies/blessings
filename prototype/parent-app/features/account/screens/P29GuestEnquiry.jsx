import { useMemo, useState } from 'react';
import { IconCalendarEvent, IconCircleCheck, IconDeviceMobile, IconNotes, IconUser } from '@tabler/icons-react';
import { Badge, Button, Chip, Input, SectionTitle } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import useGo from '../../../hooks/useGo';
import useChild from '../../../hooks/useChild';
import c from '../../../components/Card/screen.module.css';

export const meta = { id: 'P-29', title: 'Admission Enquiry & OPD', path: 'enquiry', section: 'Account', header: 'root', tabBar: true, tab: 'enquiry', states: ['default'] };

const CONCERNS = ['Speech delay', 'Occupational therapy', 'Behaviour therapy', 'Special education', 'Sensory integration', 'Developmental delay'];

export default function P29GuestEnquiry() {
  const go = useGo();
  const toast = useToast();
  const { guestUser, child, todayIso, addEnquiry, getFreeOwnerSlots } = useChild();

  const [parentName, setParentName] = useState(() => guestUser?.name || (child?.isPlaceholder ? '' : child?.parent) || '');
  const [phone, setPhone] = useState(() => (guestUser?.phone || (child?.isPlaceholder ? '' : child?.phone) || '').replace(/^\+91\s*/, '').replace(/\s+/g, ''));
  const [childName, setChildName] = useState('');
  const [age, setAge] = useState('4');
  const [concern, setConcern] = useState('Speech delay');
  const [notes, setNotes] = useState('');
  const [bookOpd, setBookOpd] = useState(true);
  const [opdDate, setOpdDate] = useState(() => todayIso);
  const [opdTime, setOpdTime] = useState('');
  const [errs, setErrs] = useState({});
  const [submitted, setSubmitted] = useState(null);

  const slotInfo = useMemo(() => getFreeOwnerSlots(opdDate, 'OPD'), [getFreeOwnerSlots, opdDate]);

  const submit = () => {
    const e = {};
    const digits = phone.replace(/\D/g, '').slice(-10);
    if (!parentName.trim()) e.parentName = 'Enter parent name';
    if (!/^\d{10}$/.test(digits)) e.phone = 'Enter 10-digit mobile number';
    if (!childName.trim()) e.childName = "Enter child's name";
    if (!age || Number(age) <= 0) e.age = 'Enter valid age';
    if (bookOpd && (!opdDate || !opdTime)) e.opd = 'Select a free OPD time slot or turn off OPD booking';
    setErrs(e);
    if (Object.keys(e).length) return;

    const appt = bookOpd && opdTime ? { date: opdDate, time: opdTime, note: notes.trim() } : null;
    const id = addEnquiry(
      {
        child: childName.trim(),
        age: Number(age) || 4,
        parent: parentName.trim(),
        phone: `+91 ${digits}`,
        concern,
        source: 'Parent App (Guest)',
        notes: notes.trim(),
      },
      appt
    );
    setSubmitted({ id, appt });
    toast(appt ? `Enquiry ${id} & OPD booked for ${formatDate(appt.date)} · ${appt.time}` : `Enquiry ${id} submitted to Front Desk`);
  };

  if (submitted) {
    return (
      <MobileScreen sunken>
        <div className={c.center}>
          <span className={[c.bigIc, c.ok].join(' ')}><IconCircleCheck size={52} stroke={1.75} /></span>
          <Badge tone="success">{submitted.id}</Badge>
          <h1 className={c.h1}>{submitted.appt ? 'Enquiry & OPD Booked!' : 'Enquiry Submitted!'}</h1>
          <p className={c.p}>
            Thank you, {parentName}.{' '}
            {submitted.appt
              ? <>Your OPD assessment for <b>{childName}</b> with <b>Ms Maninder Kaur</b> is confirmed for <b>{formatDate(submitted.appt.date)} at {submitted.appt.time}</b>.</>
              : <>Our front desk team has received your enquiry for <b>{childName}</b> and will call you on <b>+91 {phone.replace(/\D/g, '').slice(-10)}</b>.</>}
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%', marginTop: 16 }}>
            <Button onClick={() => go('learn')}>Explore Educational Videos</Button>
            <Button variant="outline" onClick={() => { setSubmitted(null); setChildName(''); setNotes(''); setOpdTime(''); }}>Submit another enquiry</Button>
          </div>
        </div>
      </MobileScreen>
    );
  }

  return (
    <MobileScreen cta={<Button onClick={submit}>{bookOpd ? 'Submit Enquiry & Book OPD' : 'Submit Enquiry'}</Button>}>
      <div className={c.hero}>
        <span className={c.heroLabel}>Blessings · Model Town, Karnal</span>
        <span className={c.heroValue} style={{ fontSize: 22 }}>Admission Enquiry &amp; OPD</span>
        <span className={c.heroSub}>Submit your child's details and optionally book a live OPD slot with Ms Maninder Kaur.</span>
      </div>

      <div className={[c.pad, c.stack].join(' ')}>
        <Input
          label="Parent / Guardian name *"
          icon={IconUser}
          value={parentName}
          onChange={(e) => { setParentName(e.target.value); setErrs((p) => ({ ...p, parentName: '' })); }}
          error={errs.parentName}
          placeholder="e.g. Ananya Sharma"
        />
        <Input
          label="Mobile number *"
          icon={IconDeviceMobile}
          prefix="+91"
          type="tel"
          inputMode="numeric"
          maxLength={10}
          value={phone}
          onChange={(e) => { setPhone(e.target.value.replace(/\D/g, '').slice(0, 10)); setErrs((p) => ({ ...p, phone: '' })); }}
          error={errs.phone}
        />
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 10 }}>
          <Input
            label="Child's name *"
            value={childName}
            onChange={(e) => { setChildName(e.target.value); setErrs((p) => ({ ...p, childName: '' })); }}
            error={errs.childName}
            placeholder="e.g. Aarav"
          />
          <Input
            label="Age (yrs) *"
            type="number"
            value={age}
            onChange={(e) => { setAge(e.target.value); setErrs((p) => ({ ...p, age: '' })); }}
            error={errs.age}
          />
        </div>
      </div>

      <SectionTitle>Primary concern / therapy</SectionTitle>
      <div className={c.chips}>
        {CONCERNS.map((x) => (
          <Chip key={x} active={concern === x} onClick={() => setConcern(x)}>{x}</Chip>
        ))}
      </div>

      <SectionTitle>Book OPD with Ms Maninder Kaur</SectionTitle>
      <div className={c.chips}>
        <Chip active={bookOpd} onClick={() => setBookOpd(true)}>Book OPD slot now</Chip>
        <Chip active={!bookOpd} onClick={() => { setBookOpd(false); setErrs((p) => ({ ...p, opd: '' })); }}>Call me back instead</Chip>
      </div>

      {bookOpd && (
        <div className={[c.pad, c.stack].join(' ')} style={{ paddingTop: 0 }}>
          <Input
            label="Preferred OPD date *"
            icon={IconCalendarEvent}
            type="date"
            min={todayIso}
            value={opdDate}
            onChange={(e) => { setOpdDate(e.target.value); setOpdTime(''); setErrs((p) => ({ ...p, opd: '' })); }}
          />
          {slotInfo.holiday ? (
            <p style={{ margin: 0, fontSize: 13, color: '#DC2626', fontWeight: 600 }}>Centre closed on {formatDate(opdDate)} ({slotInfo.holiday.name}). Please pick another date.</p>
          ) : !slotInfo.availableDay ? (
            <p style={{ margin: 0, fontSize: 13, color: '#DC2626', fontWeight: 600 }}>Ms Maninder Kaur is unavailable on this day. Please pick another date.</p>
          ) : slotInfo.freeSlots.length === 0 ? (
            <p style={{ margin: 0, fontSize: 13, color: '#D97706', fontWeight: 600 }}>All OPD slots are booked on {formatDate(opdDate)}. Try another date.</p>
          ) : (
            <div>
              <span style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 8 }}>Available slots ({slotInfo.freeSlots.length}) *</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {slotInfo.freeSlots.map((sl) => (
                  <Chip key={sl} active={opdTime === sl} onClick={() => { setOpdTime(sl); setErrs((p) => ({ ...p, opd: '' })); }}>{sl}</Chip>
                ))}
              </div>
            </div>
          )}
          {errs.opd && <span style={{ fontSize: 12, color: '#DC2626', fontWeight: 600 }}>{errs.opd}</span>}
        </div>
      )}

      <div className={c.pad}>
        <Input
          as="textarea"
          icon={IconNotes}
          label="Notes (optional)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g. Any specific concerns for the assessment"
        />
      </div>
    </MobileScreen>
  );
}
