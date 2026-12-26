import { useEffect, useMemo, useState } from 'react';
import { IconAlertTriangle, IconCalendarRepeat, IconCircleCheck, IconCopy } from '@tabler/icons-react';
import { Badge, Button, Chip, Input, Modal, Segmented } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import { Section, Full } from '@shared/web/FormGrid';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import { WEEKDAYS, toMin } from '../../../data/content';
import s from '../../desk.module.css';

const TODAY_ISO = new Date().toISOString().slice(0, 10);
const WEEKDAY_ITEMS = [
  { num: 1, name: 'Mon' },
  { num: 2, name: 'Tue' },
  { num: 3, name: 'Wed' },
  { num: 4, name: 'Thu' },
  { num: 5, name: 'Fri' },
  { num: 6, name: 'Sat' },
];

const parseIso = (iso) => {
  const [y, m, d] = String(iso || TODAY_ISO).split('-').map(Number);
  return new Date(y, m - 1, d);
};
const toIso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (iso, n) => {
  const d = parseIso(iso);
  d.setDate(d.getDate() + n);
  return toIso(d);
};
const nextWorkingDay = (iso) => {
  let d = addDays(iso || TODAY_ISO, 1);
  if (parseIso(d).getDay() === 0) d = addDays(d, 1);
  return d;
};
const endOfMonth = (iso) => {
  const d = parseIso(iso || TODAY_ISO);
  return toIso(new Date(d.getFullYear(), d.getMonth() + 1, 0));
};
const countWeekdayOccurrences = (wdNum, fromIso, toIsoStr) => {
  if (!fromIso || !toIsoStr || toIsoStr < fromIso) return 1;
  const start = parseIso(fromIso);
  const end = parseIso(toIsoStr);
  let count = 0;
  const cur = new Date(start.getTime());
  let guard = 0;
  while (cur <= end && guard < 400) {
    guard += 1;
    if (cur.getDay() === wdNum) count += 1;
    cur.setDate(cur.getDate() + 1);
  }
  return count;
};
const weekdayNumFromIso = (iso) => parseIso(iso).getDay(); // 0=Sun, 1..6=Mon..Sat
const to24h = (t) => {
  const m = toMin(t || '10:00 am');
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
const from24h = (hhmm) => {
  const [h0, m] = String(hhmm || '10:00').split(':').map(Number);
  const ap = h0 >= 12 ? 'pm' : 'am';
  const h = h0 % 12 || 12;
  return `${h}:${String(m).padStart(2, '0')} ${ap}`;
};
const minsOf24h = (hhmm) => {
  const [h, m] = String(hhmm || '10:00').split(':').map(Number);
  return h * 60 + m;
};
const addMins24h = (hhmm, add) => {
  const total = Math.min(18 * 60, minsOf24h(hhmm) + add);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

export default function DuplicateSessionModal({
  open,
  onClose,
  initialSession,
  students,
  therapists,
  specialities,
  rooms,
  timetables,
  holidays = [],
  scheduleSessions,
  onSuccess,
}) {
  const toast = useToast();
  const [mode, setMode] = useState('single'); // 'single' | 'rules'
  const [ruleKind, setRuleKind] = useState('weekdays'); // 'weekdays' | 'enrolled'
  const [studentId, setStudentId] = useState('');
  const [therapyId, setTherapyId] = useState('');
  const [therapistId, setTherapistId] = useState('');
  const [enrolmentId, setEnrolmentId] = useState('');
  const [room, setRoom] = useState('Room 1');
  const [nextDate, setNextDate] = useState(() => nextWorkingDay(TODAY_ISO));
  const [validFrom, setValidFrom] = useState(() => nextWorkingDay(TODAY_ISO));
  const [validTo, setValidTo] = useState(() => endOfMonth(nextWorkingDay(TODAY_ISO)));
  const [start24, setStart24] = useState('10:00');
  const [end24, setEnd24] = useState('11:00');
  const [selectedDays, setSelectedDays] = useState([1, 2, 3, 4, 5]);
  const [skipClashes, setSkipClashes] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const resolveTherapyId = (nameOrId) => {
    const found = specialities.find((sp) => sp.id === nameOrId || sp.name === nameOrId || sp.short === nameOrId);
    return found?.id || nameOrId || '';
  };
  const therapyName = (nameOrId) =>
    specialities.find((sp) => sp.id === nameOrId || sp.name === nameOrId)?.name || nameOrId || 'Therapy';
  const therapistName = (id) => therapists.find((t) => t.id === id)?.name || 'Teacher';

  useEffect(() => {
    if (!open) return;
    if (initialSession) {
      const st = initialSession.c;
      const tId = resolveTherapyId(initialSession.therapy);
      const baseDate = initialSession.date || initialSession.validFrom || TODAY_ISO;
      const defNext = nextWorkingDay(baseDate);
      setMode('single');
      setRuleKind('weekdays');
      setStudentId(st.id);
      setTherapyId(tId);
      setTherapistId(initialSession.therapist || '');
      setEnrolmentId(initialSession.enrolmentId || '');
      setRoom(initialSession.room || 'Room 1');
      setNextDate(defNext);
      setValidFrom(defNext);
      setValidTo(endOfMonth(defNext));
      setStart24(to24h(initialSession.start));
      setEnd24(to24h(initialSession.end));
      const srcWd = initialSession.weekday || weekdayNumFromIso(defNext) || 1;
      setSelectedDays([1, 2, 3, 4, 5].includes(srcWd) ? [1, 2, 3, 4, 5] : [1, 2, 3, 4, 5, 6]);
    } else {
      const defNext = nextWorkingDay(TODAY_ISO);
      const firstSt = students.find((x) => x.status === 'Active') || students[0];
      const firstEnrol = firstSt?.enrolments?.[0] || firstSt?.therapies?.[0];
      setMode('rules');
      setRuleKind('enrolled');
      setStudentId(firstSt?.id || '');
      setTherapyId(firstEnrol?.therapyTypeId || firstEnrol?.t || '');
      setTherapistId(firstEnrol?.therapistId || firstEnrol?.th || '');
      setEnrolmentId(firstEnrol?.id || '');
      const thObj = therapists.find((t) => t.id === (firstEnrol?.therapistId || firstEnrol?.th));
      setRoom(thObj?.room || rooms[0]?.name || 'Room 1');
      setNextDate(defNext);
      setValidFrom(defNext);
      setValidTo(endOfMonth(defNext));
      setStart24('10:00');
      setEnd24('11:00');
      setSelectedDays([1, 2, 3, 4, 5]);
    }
  }, [open, initialSession]);

  const student = useMemo(() => students.find((x) => x.id === studentId) || null, [students, studentId]);

  const activeEnrolments = useMemo(() => {
    if (!student) return [];
    if (Array.isArray(student.enrolments) && student.enrolments.length) {
      return student.enrolments.map((e) => ({
        id: e.id,
        therapyTypeId: e.therapyTypeId,
        therapyName: e.therapyName || therapyName(e.therapyTypeId),
        therapistId: e.therapistId,
        therapistName: e.therapistName || therapistName(e.therapistId),
        room: therapists.find((t) => t.id === e.therapistId)?.room || rooms[0]?.name || 'Room 1',
      }));
    }
    return (student.therapies || []).map((t, idx) => ({
      id: `alloc-${idx}`,
      therapyTypeId: t.t,
      therapyName: therapyName(t.t),
      therapistId: t.th,
      therapistName: therapistName(t.th),
      room: therapists.find((th) => th.id === t.th)?.room || rooms[0]?.name || 'Room 1',
    }));
  }, [student, therapists, specialities, rooms]);

  const onChangeStudent = (id) => {
    setStudentId(id);
    const st = students.find((x) => x.id === id);
    const first = st?.enrolments?.[0] || st?.therapies?.[0];
    const thId = first?.therapistId || first?.th || '';
    const thObj = therapists.find((t) => t.id === thId);
    setTherapyId(first?.therapyTypeId || first?.t || '');
    setTherapistId(thId);
    setEnrolmentId(first?.id || '');
    if (thObj?.room) setRoom(thObj.room);
  };

  const hasWeekdayInOverlap = (wdNum, aFrom, aTo, bFrom, bTo) => {
    const startIso = [aFrom, bFrom].filter(Boolean).sort().pop();
    const ends = [aTo, bTo].filter(Boolean).sort();
    const endIso = ends.length ? ends[0] : null;
    if (!startIso) return true;
    if (endIso && endIso < startIso) return false;
    const cur = parseIso(startIso);
    const maxEnd = endIso ? parseIso(endIso) : new Date(cur.getTime() + 14 * 86400000);
    let guard = 0;
    while (cur <= maxEnd && guard < 400) {
      guard += 1;
      if (cur.getDay() === wdNum) return true;
      cur.setDate(cur.getDate() + 1);
    }
    return false;
  };

  // Check max booked hours on any single date matching wdNum within [rangeFrom, rangeTo]
  const bookedHoursOnRange = (wdNum, rangeFrom, rangeTo = null) => {
    if (!student) return 0;
    const dayName = WEEKDAYS[wdNum - 1];
    const dayObj = (timetables[student.id] || []).find((d) => d.day === dayName);
    if (!dayObj?.sessions?.length) return 0;
    const matching = dayObj.sessions.filter((x) =>
      hasWeekdayInOverlap(wdNum, x.validFrom, x.validTo, rangeFrom, rangeTo)
    );
    if (!matching.length) return 0;
    // If all matching sessions have disjoint dates, don't sum different weeks together
    let maxHrs = 0;
    for (const s1 of matching) {
      let daySum = 0;
      for (const s2 of matching) {
        const overlap =
          (!s1.validTo || !s2.validFrom || s1.validTo >= s2.validFrom) &&
          (!s2.validTo || !s1.validFrom || s2.validTo >= s1.validFrom);
        if (overlap) daySum += Math.max(0.5, (toMin(s2.end) - toMin(s2.start)) / 60);
      }
      if (daySum > maxHrs) maxHrs = daySum;
    }
    return Math.round(maxHrs * 10) / 10;
  };

  const checkSlotClash = (wdNum, thId, st24, en24, rangeFrom, rangeTo = null) => {
    const stM = minsOf24h(st24);
    const enM = minsOf24h(en24);
    if (enM <= stM) return 'End time must be after start time';
    if (stM < 9 * 60 || enM > 18 * 60) return 'Outside centre hours (9:00 am – 6:00 pm)';
    const dayName = WEEKDAYS[wdNum - 1];
    for (const c of students.filter((k) => k.status === 'Active')) {
      for (const d of timetables[c.id] || []) {
        if (d.day !== dayName) continue;
        for (const x of d.sessions || []) {
          if (!hasWeekdayInOverlap(wdNum, x.validFrom, x.validTo, rangeFrom, rangeTo)) continue;
          const xSt = toMin(x.start);
          const xEn = toMin(x.end);
          if (xSt < enM && xEn > stM) {
            if (c.id === studentId) return `${c.name} already has ${x.therapy} (${x.start} – ${x.end})`;
            if (x.therapist === thId) return `${therapistName(thId)} busy with ${c.name} (${x.start} – ${x.end})`;
          }
        }
      }
    }
    return '';
  };

  const holidayMatch = (iso) =>
    holidays.find((h) => (h.day || h.date || '').slice(0, 10) === iso) || null;

  // Build planned slots preview for both modes
  const plannedSlots = useMemo(() => {
    if (!student) return [];
    const enrolledHrs = Number(student.hours || 1);

    if (mode === 'single') {
      const wdNum = weekdayNumFromIso(nextDate);
      if (wdNum === 0) {
        return [{
          key: 'sun',
          weekday: 0,
          dayLabel: `${formatDate(nextDate)} (Sun)`,
          therapyId,
          therapyLabel: therapyName(therapyId),
          therapistId,
          therapistLabel: therapistName(therapistId),
          enrolmentId,
          room,
          start24,
          end24,
          validFrom: nextDate,
          clash: 'Centre is closed on Sunday. Pick Mon–Sat.',
          overHours: false,
          holiday: null,
        }];
      }
      const durH = Math.max(0.5, (minsOf24h(end24) - minsOf24h(start24)) / 60);
      const clashMsg = checkSlotClash(wdNum, therapistId, start24, end24, nextDate, nextDate);
      const hol = holidayMatch(nextDate);
      const totalHrs = Math.round((bookedHoursOnRange(wdNum, nextDate, nextDate) + durH) * 10) / 10;
      return [{
        key: `${wdNum}-${start24}`,
        weekday: wdNum,
        dayLabel: `${WEEKDAYS[wdNum - 1]} · ${formatDate(nextDate)}`,
        therapyId,
        therapyLabel: therapyName(therapyId),
        therapistId,
        therapistLabel: therapistName(therapistId),
        enrolmentId,
        room,
        start24,
        end24,
        validFrom: nextDate,
        validTo: nextDate,
        clash: clashMsg,
        overHours: totalHrs > enrolledHrs,
        totalHrs,
        enrolledHrs,
        holiday: hol?.name || hol?.reason || null,
      }];
    }

    // Rules mode
    const items = [];
    const sortedDays = [...selectedDays].sort((a, b) => a - b);
    if (ruleKind === 'enrolled' && activeEnrolments.length > 0) {
      // Distribute enrolled hours across active enrolments back-to-back
      const count = activeEnrolments.length;
      const perSlotMins = Math.max(30, Math.floor(((enrolledHrs * 60) / count) / 30) * 30);
      for (const wdNum of sortedDays) {
        let cursor = start24;
        let dayAddedHrs = 0;
        const existingHrs = bookedHoursOnRange(wdNum, validFrom, validTo || null);
        for (const en of activeEnrolments) {
          const slotEnd = addMins24h(cursor, perSlotMins);
          const durH = (minsOf24h(slotEnd) - minsOf24h(cursor)) / 60;
          dayAddedHrs += durH;
          const clashMsg = checkSlotClash(wdNum, en.therapistId, cursor, slotEnd, validFrom, validTo || null);
          const occ = validTo ? countWeekdayOccurrences(wdNum, validFrom, validTo) : 1;
          if (validTo && occ === 0) continue;
          const totalHrs = Math.round((existingHrs + dayAddedHrs) * 10) / 10;
          items.push({
            key: `${wdNum}-${en.id}-${cursor}`,
            weekday: wdNum,
            dayLabel: validTo && occ > 1 ? `${WEEKDAYS[wdNum - 1]} (${occ} dates)` : WEEKDAYS[wdNum - 1],
            occurrences: occ,
            therapyId: en.therapyTypeId,
            therapyLabel: en.therapyName,
            therapistId: en.therapistId,
            therapistLabel: en.therapistName,
            enrolmentId: en.id.startsWith('alloc-') ? undefined : en.id,
            room: en.room || room,
            start24: cursor,
            end24: slotEnd,
            validFrom,
            validTo: validTo || null,
            clash: clashMsg,
            overHours: totalHrs > enrolledHrs,
            totalHrs,
            enrolledHrs,
          });
          cursor = slotEnd;
        }
      }
    } else {
      const durH = Math.max(0.5, (minsOf24h(end24) - minsOf24h(start24)) / 60);
      for (const wdNum of sortedDays) {
        const clashMsg = checkSlotClash(wdNum, therapistId, start24, end24, validFrom, validTo || null);
        const totalHrs = Math.round((bookedHoursOnRange(wdNum, validFrom, validTo || null) + durH) * 10) / 10;
        const occ = validTo ? countWeekdayOccurrences(wdNum, validFrom, validTo) : 1;
        if (validTo && occ === 0) continue;
        items.push({
          key: `${wdNum}-${start24}`,
          weekday: wdNum,
          dayLabel: validTo && occ > 1 ? `${WEEKDAYS[wdNum - 1]} (${occ} dates)` : WEEKDAYS[wdNum - 1],
          occurrences: occ,
          therapyId,
          therapyLabel: therapyName(therapyId),
          therapistId,
          therapistLabel: therapistName(therapistId),
          enrolmentId,
          room,
          start24,
          end24,
          validFrom,
          validTo: validTo || null,
          clash: clashMsg,
          overHours: totalHrs > enrolledHrs,
          totalHrs,
          enrolledHrs,
        });
      }
    }
    return items;
  }, [student, mode, ruleKind, nextDate, validFrom, validTo, start24, end24, therapyId, therapistId, enrolmentId, room, selectedDays, activeEnrolments, timetables, students, holidays]);

  const readySlots = useMemo(() => plannedSlots.filter((x) => !x.clash && x.weekday >= 1), [plannedSlots]);
  const totalBookCount = useMemo(
    () => readySlots.reduce((sum, x) => sum + (x.occurrences ?? 1), 0),
    [readySlots]
  );
  const clashCount = plannedSlots.length - readySlots.length;
  const anyOverHours = readySlots.some((x) => x.overHours);

  const toggleDay = (num) => {
    setSelectedDays((prev) => (prev.includes(num) ? prev.filter((d) => d !== num) : [...prev, num].sort((a, b) => a - b)));
  };

  const handleBook = async () => {
    const targets = skipClashes ? readySlots : plannedSlots;
    if (!targets.length) {
      toast.error('No valid non-clashing slots to book');
      return;
    }
    if (!skipClashes && clashCount > 0) {
      toast.error('Resolve clashing slots or enable "Skip clashing days"');
      return;
    }
    setSubmitting(true);
    try {
      // Group by (enrolmentId, therapyId, therapistId, start24, end24, room, validFrom) to batch weekdays in one API call
      const groups = new Map();
      for (const item of targets) {
        const gKey = `${item.enrolmentId || ''}|${item.therapyId}|${item.therapistId}|${item.start24}|${item.end24}|${item.room}|${item.validFrom}|${item.validTo || ''}`;
        if (!groups.has(gKey)) {
          groups.set(gKey, { ...item, weekdays: [] });
        }
        groups.get(gKey).weekdays.push(item.weekday);
      }
      for (const g of groups.values()) {
        await scheduleSessions({
          childId: studentId,
          enrolmentId: g.enrolmentId || undefined,
          therapy: g.therapyId,
          therapistId: g.therapistId,
          weekdays: g.weekdays,
          validFrom: g.validFrom,
          validTo: g.validTo ?? null,
          start: from24h(g.start24),
          end: from24h(g.end24),
          room: g.room,
        });
      }
      onClose();
      onSuccess?.(
        totalBookCount === 1
          ? `Duplicated session for ${student.name} on ${targets[0].dayLabel}`
          : `Booked ${totalBookCount} sessions for ${student.name}`
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to duplicate sessions'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialSession ? `Duplicate session · ${initialSession.c.name}` : 'Duplicate & Rules Utility'}
      width="lg"
      footer={
        <>
          <Button size="sm" block={false} variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
          <Button
            size="sm"
            block={false}
            disabled={submitting || !student || !readySlots.length || (!skipClashes && clashCount > 0)}
            onClick={handleBook}
          >
            <IconCopy size={16} />
            {submitting
              ? 'Booking…'
              : mode === 'single'
                ? 'Duplicate session'
                : validTo
                  ? `Book ${totalBookCount} session${totalBookCount === 1 ? '' : 's'}`
                  : `Book ${readySlots.length} weekly rule${readySlots.length === 1 ? '' : 's'}`}
          </Button>
        </>
      }
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: 'single', label: 'Next date (1-click)' },
            { value: 'rules', label: 'Repeat by rules' },
          ]}
        />
        {mode === 'rules' && (
          <Segmented
            value={ruleKind}
            onChange={setRuleKind}
            options={[
              { value: 'weekdays', label: 'Same session on days' },
              { value: 'enrolled', label: 'Fill enrolled therapies' },
            ]}
          />
        )}
      </div>

      {!initialSession && (
        <Section title="1. Select student">
          <SearchSelect
            label="Student *"
            value={studentId}
            onChange={onChangeStudent}
            placeholder="Choose an admitted student…"
            options={students.map((x) => ({ value: x.id, label: `${x.name} · ${x.adm}`, sub: `${x.parent} · ${x.hours} hrs/day` }))}
          />
        </Section>
      )}

      {student && (
        <div className={s.dupSummary}>
          <div className={s.dupSummaryTop}>
            <span>{student.name} ({student.adm}) · Enrolled {student.hours} hr{Number(student.hours) === 1 ? '' : 's'}/day</span>
            <Badge tone="brand">{activeEnrolments.length} enrolled {activeEnrolments.length === 1 ? 'therapy' : 'therapies'}</Badge>
          </div>
          <div className={s.dupChips}>
            {activeEnrolments.length ? (
              activeEnrolments.map((en) => (
                <Chip key={`${en.id}-${en.therapyTypeId}`} active>
                  {en.therapyName} · {en.therapistName}
                </Chip>
              ))
            ) : (
              <span>No therapies allocated yet — assign in Student Allocations first.</span>
            )}
          </div>
        </div>
      )}

      {student && mode === 'single' && (
        <Section title="Select next date & time">
          <Input label="Next date *" type="date" value={nextDate} onChange={(e) => setNextDate(e.target.value)} />
          <SearchSelect
            label="Room *"
            value={room}
            onChange={setRoom}
            options={rooms.filter((r) => r.status === 'Active').map((r) => ({ value: r.name, label: r.name, sub: `${r.floor} · ${r.type}` }))}
          />
          <Input label="Start time *" type="time" value={start24} onChange={(e) => setStart24(e.target.value)} />
          <Input label="End time *" type="time" value={end24} onChange={(e) => setEnd24(e.target.value)} />
        </Section>
      )}

      {student && mode === 'rules' && (
        <Section title="Duplication rules" desc={ruleKind === 'enrolled' ? 'Schedules each enrolled therapy back-to-back within the student’s daily hours.' : 'Repeats this session across the selected weekdays from the start date.'}>
          <Full>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className={s.dupChips}>
                {WEEKDAY_ITEMS.map((w) => (
                  <Chip key={w.num} active={selectedDays.includes(w.num)} onClick={() => toggleDay(w.num)}>
                    {w.name}
                  </Chip>
                ))}
              </div>
              <div className={s.dupChips}>
                <Button size="xs" block={false} variant="outline" onClick={() => setSelectedDays([1, 2, 3, 4, 5])}>Mon–Fri</Button>
                <Button size="xs" block={false} variant="outline" onClick={() => setSelectedDays([1, 2, 3, 4, 5, 6])}>Mon–Sat</Button>
                <Button size="xs" block={false} variant="outline" onClick={() => setSelectedDays([1, 3, 5])}>M / W / F</Button>
                <Button size="xs" block={false} variant="outline" onClick={() => setSelectedDays([2, 4, 6])}>T / T / S</Button>
              </div>
            </div>
          </Full>
          <Input label="Effective from *" type="date" value={validFrom} onChange={(e) => setValidFrom(e.target.value)} />
          <Input label="Repeat until (leave blank for ongoing)" type="date" value={validTo} onChange={(e) => setValidTo(e.target.value)} />
          <Full>
            <div className={s.dupChips}>
              <Button size="xs" block={false} variant="outline" onClick={() => setValidTo(addDays(validFrom, 6))}>1 week</Button>
              <Button size="xs" block={false} variant="outline" onClick={() => setValidTo(endOfMonth(validFrom))}>End of month</Button>
              <Button size="xs" block={false} variant="outline" onClick={() => setValidTo(addDays(validFrom, 27))}>4 weeks</Button>
              <Button size="xs" block={false} variant="outline" onClick={() => setValidTo('')}>Ongoing</Button>
            </div>
          </Full>
          <Input label="Start time *" type="time" value={start24} onChange={(e) => setStart24(e.target.value)} />
          {ruleKind === 'weekdays' && (
            <>
              <Input label="End time *" type="time" value={end24} onChange={(e) => setEnd24(e.target.value)} />
              <SearchSelect
                label="Room *"
                value={room}
                onChange={setRoom}
                options={rooms.filter((r) => r.status === 'Active').map((r) => ({ value: r.name, label: r.name, sub: `${r.floor} · ${r.type}` }))}
              />
            </>
          )}
          <Full>
            <label className={s.dupCheck}>
              <input type="checkbox" checked={skipClashes} onChange={(e) => setSkipClashes(e.target.checked)} />
              Skip clashing days automatically and book all free slots
            </label>
          </Full>
        </Section>
      )}

      {student && plannedSlots.length > 0 && (
        <Section title={`Preview (${mode === 'rules' && validTo ? `${totalBookCount} sessions` : `${readySlots.length} ready`}${clashCount ? ` · ${clashCount} clash` : ''})`}>
          <Full>
            <div className={s.dupList}>
              {plannedSlots.map((item) => (
                <div key={item.key} className={`${s.dupRow} ${item.clash ? s.dupRowClash : ''}`}>
                  <div className={s.dupRowInfo}>
                    <b>{item.dayLabel} · {from24h(item.start24)} – {from24h(item.end24)}</b>
                    <span>{item.therapyLabel} · {item.therapistLabel} · {item.room}</span>
                    {item.clash && <span>{item.clash}</span>}
                    {!item.clash && item.holiday && <span>Holiday note: {item.holiday}</span>}
                  </div>
                  <div>
                    {item.clash ? (
                      <Badge tone="danger">Clash</Badge>
                    ) : item.overHours ? (
                      <Badge tone="warning">{item.totalHrs}/{item.enrolledHrs}h</Badge>
                    ) : (
                      <Badge tone="success">Ready</Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Full>
          {anyOverHours && (
            <Full>
              <div className={s.warn}>
                <IconAlertTriangle size={16} /> One or more days exceed {student.name}’s enrolled {student.hours} hr/day plan.
              </div>
            </Full>
          )}
          {!anyOverHours && readySlots.length > 0 && (
            <Full>
              <div className={s.okNote}>
                <IconCircleCheck size={16} /> {readySlots.length} session{readySlots.length === 1 ? '' : 's'} within enrolled plan and free of clashes.
              </div>
            </Full>
          )}
        </Section>
      )}
    </Modal>
  );
}
