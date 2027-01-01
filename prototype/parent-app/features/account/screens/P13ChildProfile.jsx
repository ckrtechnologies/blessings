import { useMemo, useState } from 'react';
import {
  IconAlertTriangle,
  IconCalendar,
  IconCalendarCheck,
  IconCalendarOff,
  IconCalendarX,
  IconChevronLeft,
  IconChevronRight,
  IconDownload,
  IconId,
  IconMapPin,
  IconPhone,
  IconPill,
  IconReceipt2,
  IconShieldCheck,
  IconStethoscope,
  IconUser,
} from '@tabler/icons-react';
import { Avatar, Badge, Button, Chip, Input, ListRow, SectionTitle, getAvatarUrl } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useToast from '@shared/hooks/useToast';
import { formatDate, formatINR, monthLabel } from '@shared/utils/format';
import { exportReceiptPdf } from '@shared/utils/exportData';
import useChild from '../../../hooks/useChild';
import s from '../account.module.css';
import c from '../../../components/Card/screen.module.css';

export const meta = { id: 'P-13', title: 'Child 360 (Complete Profile)', path: 'profile', section: 'Account', header: 'stack', appTitle: 'Child 360', back: 'home', tabBar: false, states: ['default'] };

const attIcon = { Attended: IconCalendarCheck, Absent: IconCalendarX, Cancelled: IconCalendarOff };
const attTone = { Attended: 'success', Absent: 'error', Cancelled: undefined };

export default function P13ChildProfile() {
  const toast = useToast();
  const { child, therapies, intake, fees, receipts, timetable, attendance, summary, todayIso } = useChild();
  const [tab, setTab] = useState('overview');
  const [attFilter, setAttFilter] = useState('month'); // month | year | custom
  const [selMonth, setSelMonth] = useState(() => todayIso.slice(0, 7));
  const [selYear, setSelYear] = useState(() => Number(todayIso.slice(0, 4)));
  const [fromDate, setFromDate] = useState(() => `${todayIso.slice(0, 7)}-01`);
  const [toDate, setToDate] = useState(() => todayIso);

  const father = child.father || {};
  const mother = child.mother || {};
  const flatSessions = timetable.flatMap((d) => (d.sessions || []).map((x) => ({ ...x, day: d.day })));
  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'intake', label: 'Intake & Parents' },
    { id: 'fees', label: `Fees (${fees.length})` },
    { id: 'schedule', label: `Schedule (${flatSessions.length})` },
    { id: 'attendance', label: `Attendance (${attendance.length})` },
  ];

  const shiftMonth = (delta) => {
    const [y, m] = selMonth.split('-').map(Number);
    const dt = new Date(y, m - 1 + delta, 1);
    setSelMonth(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`);
  };

  const filteredAtt = useMemo(() => {
    return attendance.filter((a) => {
      if (attFilter === 'month') return (a.date || '').startsWith(selMonth);
      if (attFilter === 'year') return (a.date || '').startsWith(String(selYear));
      if (attFilter === 'custom') {
        if (fromDate && a.date < fromDate) return false;
        if (toDate && a.date > toDate) return false;
      }
      return true;
    });
  }, [attendance, attFilter, selMonth, selYear, fromDate, toDate]);

  const filteredHrs = Math.round(filteredAtt.filter((a) => a.status === 'Attended').reduce((n, a) => n + (Number(a.hours) || 0), 0) * 10) / 10;

  return (
    <MobileScreen sunken>
      <div className={s.head}>
        <Avatar id={child.avatar || child.id} name={child.name} size="lg" ring />
        <div>
          <b>{child.name}</b>
          <span>{child.adm} · {child.age} yrs · {child.gender} · since {formatDate(child.since)}</span>
          <Badge>{child.status}</Badge>
        </div>
      </div>

      <div className={c.chips}>
        {tabs.map((t) => (
          <Chip key={t.id} active={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</Chip>
        ))}
      </div>

      {tab === 'overview' && (
        <>
          <SectionTitle>Therapy plan</SectionTitle>
          <ListRow
            icon={IconCalendar}
            title={`${child.hours} hrs per day`}
            subtitle={`Mon–Sat · ${flatSessions.length} ${flatSessions.length === 1 ? 'session' : 'sessions'} scheduled`}
            right={formatINR(child.fee)}
            meta="per month"
          />
          {child.discount > 0 && (
            <ListRow icon={IconReceipt2} tone="success" title="Monthly discount" subtitle="Applied by centre admin" right={`− ${formatINR(child.discount)}`} />
          )}
          <ListRow icon={IconCalendarCheck} title="Attended hours" subtitle={`${summary.attended} attended · ${summary.absent} absent`} right={`${summary.hoursDone} hrs`} />

          <SectionTitle>Assigned therapies &amp; teachers</SectionTitle>
          {therapies.length ? therapies.map((t) => (
            <ListRow
              key={`${t.id}-${t.therapist.id}`}
              avatar={getAvatarUrl(t.therapist.avatar || t.therapist.id, t.therapist.name, 'teacher')}
              title={t.name}
              subtitle={`${t.therapist.name}${t.therapist.room ? ` · ${t.therapist.room}` : ''}`}
            />
          )) : <ListRow icon={IconStethoscope} title="No therapies allocated yet" subtitle="Front desk will allocate therapists soon." />}

          <SectionTitle>Admission details</SectionTitle>
          <ListRow icon={IconId} title={child.adm} subtitle={`Admission date: ${formatDate(child.since)}`} />
          <ListRow icon={IconPhone} title={child.parent} subtitle={`${child.relation || 'Parent'} · ${child.phone}${child.email ? ` · ${child.email}` : ''}`} />
          <ListRow icon={IconMapPin} title={child.area || 'Karnal'} subtitle={child.address || 'Karnal, Haryana'} />
        </>
      )}

      {tab === 'intake' && (
        <>
          <SectionTitle>Health &amp; clinical intake</SectionTitle>
          {intake.alerts.length > 0 && (
            <ListRow icon={IconAlertTriangle} tone="error" title={`Alert: ${intake.alerts.join(', ')}`} subtitle="Highlighted to your child's therapists" />
          )}
          <ListRow icon={IconStethoscope} title={intake.diagnosis} subtitle={`DOB: ${child.dob ? formatDate(child.dob) : '—'} · Weight: ${intake.weight} · Height: ${intake.height}`} />
          <ListRow icon={IconCalendar} title="Reported conditions" subtitle={intake.yes.length ? intake.yes.join(', ') : 'None reported'} />
          <ListRow icon={IconAlertTriangle} title="Food / medicine allergy" subtitle={child.allergyNote || 'None reported'} />
          <ListRow icon={IconPill} title="On-going medicines" subtitle={intake.medicines} />

          <SectionTitle>Parents &amp; family details</SectionTitle>
          <ListRow
            icon={IconUser}
            title={mother.name || (child.relation === 'Mother' ? child.parent : 'Not provided')}
            subtitle={`Mother${mother.occ ? ` · ${mother.occ}` : ''}${mother.phone ? ` · +91 ${mother.phone}` : (child.relation === 'Mother' ? ` · ${child.phone}` : '')}`}
          />
          <ListRow
            icon={IconUser}
            title={father.name || (child.relation === 'Father' ? child.parent : 'Not provided')}
            subtitle={`Father${father.occ ? ` · ${father.occ}` : ''}${father.phone ? ` · +91 ${father.phone}` : (child.relation === 'Father' ? ` · ${child.phone}` : '')}`}
          />
          <ListRow icon={IconId} title={child.aadhaar ? `XXXX-XXXX-${child.aadhaar}` : 'Not provided'} subtitle="Child Aadhaar (last 4 digits)" />
          <ListRow icon={IconMapPin} title={child.address || child.area || 'Not provided'} subtitle={`City / Area: ${child.area || 'Karnal'}`} />
          <ListRow icon={IconShieldCheck} tone="success" title="Consent recorded" subtitle={`Declaration by ${child.parent} · ${formatDate(intake.declaration.date)}`} />
        </>
      )}

      {tab === 'fees' && (
        <>
          <SectionTitle>Fee ledger</SectionTitle>
          {fees.length ? fees.map((f) => {
            const net = Math.max(0, (f.amount || 0) - (f.discount || 0));
            const bal = Math.max(0, net - (f.paid || 0));
            return (
              <ListRow
                key={f.id}
                icon={IconReceipt2}
                tone={bal === 0 ? 'success' : 'accent'}
                title={`${monthLabel(f.month)}${f.prorataNote ? ` · ${f.prorataNote}` : ''}`}
                subtitle={`Due ${formatDate(f.dueDate)} · Paid ${formatINR(f.paid || 0)}${f.method && f.method !== '—' ? ` · ${f.method}` : ''}`}
                right={bal > 0 ? formatINR(bal) : formatINR(net)}
                meta={<Badge tone={bal === 0 ? 'success' : 'warning'}>{f.status}</Badge>}
              />
            );
          }) : <ListRow icon={IconReceipt2} title="No fee invoices yet" subtitle="Invoices appear here once generated." />}

          {receipts.length > 0 && (
            <>
              <SectionTitle>Receipts issued</SectionTitle>
              {receipts.map((r) => (
                <div key={r.no} style={{ padding: '0 16px 8px' }}>
                  <ListRow
                    icon={IconReceipt2}
                    tone="success"
                    title={r.no}
                    subtitle={`${formatDate(r.date)} · ${r.mode}`}
                    right={formatINR(r.amount)}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => { if (!exportReceiptPdf({ ...r, ref: r.txn, enteredBy: r.by }, child)) toast('Allow popups to download receipt PDF'); }}
                  >
                    <IconDownload size={16} />Download Receipt PDF
                  </Button>
                </div>
              ))}
            </>
          )}
        </>
      )}

      {tab === 'schedule' && (
        <>
          <SectionTitle>Booked sessions ({flatSessions.length})</SectionTitle>
          {flatSessions.length ? flatSessions.map((x, idx) => (
            <ListRow
              key={`${x.day}-${x.start}-${idx}`}
              avatar={getAvatarUrl(x.therapistObj?.avatar || x.therapist, x.therapistObj?.name, 'teacher')}
              title={`${x.date ? formatDate(x.date) : x.day} · ${x.start} – ${x.end}`}
              subtitle={`${x.therapyName} · ${x.therapistObj?.name || 'Teacher'} · ${x.room}`}
            />
          )) : <ListRow icon={IconCalendarOff} title="No sessions booked yet" subtitle="Booked sessions from Front Desk appear here." />}
        </>
      )}

      {tab === 'attendance' && (
        <>
          <div className={c.chips}>
            {[
              { id: 'month', label: 'Month-wise' },
              { id: 'year', label: 'Year-wise' },
              { id: 'custom', label: 'Custom' },
            ].map((p) => (
              <Chip key={p.id} active={attFilter === p.id} onClick={() => setAttFilter(p.id)}>{p.label}</Chip>
            ))}
          </div>
          {attFilter === 'month' && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px 8px' }}>
              <button type="button" onClick={() => shiftMonth(-1)} aria-label="Previous month" style={{ border: '1px solid #E2E8F0', background: '#FFF', borderRadius: 8, width: 32, height: 32, display: 'grid', placeItems: 'center', cursor: 'pointer' }}><IconChevronLeft size={18} /></button>
              <b style={{ fontSize: 13 }}>{monthLabel(selMonth)}</b>
              <button type="button" onClick={() => shiftMonth(1)} aria-label="Next month" style={{ border: '1px solid #E2E8F0', background: '#FFF', borderRadius: 8, width: 32, height: 32, display: 'grid', placeItems: 'center', cursor: 'pointer' }}><IconChevronRight size={18} /></button>
            </div>
          )}
          {attFilter === 'year' && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px 8px' }}>
              <button type="button" onClick={() => setSelYear((y) => y - 1)} aria-label="Previous year" style={{ border: '1px solid #E2E8F0', background: '#FFF', borderRadius: 8, width: 32, height: 32, display: 'grid', placeItems: 'center', cursor: 'pointer' }}><IconChevronLeft size={18} /></button>
              <b style={{ fontSize: 13 }}>Year {selYear}</b>
              <button type="button" onClick={() => setSelYear((y) => y + 1)} aria-label="Next year" style={{ border: '1px solid #E2E8F0', background: '#FFF', borderRadius: 8, width: 32, height: 32, display: 'grid', placeItems: 'center', cursor: 'pointer' }}><IconChevronRight size={18} /></button>
            </div>
          )}
          {attFilter === 'custom' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, padding: '0 16px 8px' }}>
              <Input label="From" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
              <Input label="To" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </div>
          )}
          <SectionTitle>Attendance ({filteredAtt.length} · {filteredHrs} hrs)</SectionTitle>
          {filteredAtt.length ? filteredAtt.map((a) => {
            const timeRef = a.scheduledStart && a.scheduledEnd
              ? `${a.scheduledStart} – ${a.scheduledEnd}`
              : (a.checkInAt ? `In ${a.checkInAt}${a.checkOutAt ? ` · Out ${a.checkOutAt}` : ''}` : 'Time not specified');
            return (
              <ListRow
                key={a.id || a.date}
                icon={attIcon[a.status] || IconCalendarCheck}
                tone={attTone[a.status]}
                title={`${formatDate(a.date)} · ${a.therapy}`}
                subtitle={`${timeRef} · ${a.therapistName} · ${a.room}`}
                right={a.hours ? `${a.hours} hrs` : '—'}
                meta={<Badge>{a.status}</Badge>}
              />
            );
          }) : <ListRow icon={IconCalendarOff} title="No attendance in this period" subtitle="Switch month/year or adjust custom dates." />}
        </>
      )}

      <p className={s.note}>Records are visible only to authorised staff and your child's therapists.</p>
    </MobileScreen>
  );
}
