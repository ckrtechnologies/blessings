// FD-04 Student 360 (Front Desk) — 1:1 prototype PageHeader + Tabs + non-health/non-money RBAC view
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { IconArrowLeft, IconCalendarTime, IconLock } from '@tabler/icons-react';
import { Avatar, Badge, Button, StateView } from '@shared/ui';
import { formatDate } from '@shared/utils/format';
import PageHeader from '@shared/web/PageHeader';
import Tabs from '@shared/web/Tabs';
import DataTable from '@shared/web/DataTable';
import { useGetStudent360Query } from '../deskApi';
import p from '@shared/web/page.module.css';

const WEEKDAY_NAMES = { 1: 'Mon', 2: 'Tue', 3: 'Wed', 4: 'Thu', 5: 'Fri', 6: 'Sat' };

export function FD04Student360() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const { data, isLoading, error, refetch } = useGetStudent360Query(id);

  if (isLoading) return <StateView status="loading" />;
  if (error || !data) {
    return (
      <StateView
        status="error"
        title="Could not load Student 360"
        text={error?.data?.error?.message}
        onRetry={refetch}
      />
    );
  }

  const student = data.student || data;
  const enrolments = data.enrolments || [];
  const slots = data.slots || data.timetable || [];

  const enrolmentCols = [
    { key: 'therapyName', label: 'Therapy', render: (r) => <b>{r.therapyName || r.therapyTypeName || '—'}</b> },
    { key: 'therapistName', label: 'Teacher', render: (r) => r.therapistName || '—' },
    { key: 'hoursPerWeek', label: 'Hrs/Wk', render: (r) => r.hoursPerWeek ?? '—' },
    { key: 'status', label: 'Status', render: (r) => <Badge>{r.status || 'active'}</Badge> },
  ];

  const slotCols = [
    { key: 'weekday', label: 'Day', render: (r) => <Badge>{WEEKDAY_NAMES[r.weekday] || r.weekday}</Badge> },
    { key: 'startAt', label: 'Time', render: (r) => <b>{r.startAt} ({r.hours || 1}h)</b> },
    { key: 'therapyName', label: 'Therapy', render: (r) => r.therapyName || '—' },
    { key: 'therapistName', label: 'Teacher', render: (r) => r.therapistName || '—' },
    { key: 'room', label: 'Room', render: (r) => r.room || '—' },
  ];

  return (
    <>
      <PageHeader
        root="Front desk"
        crumbs={['Students', student.admissionNo || student.fullName]}
        title={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <Avatar id={student.id} name={student.fullName} size="sm" />
            <span>{student.fullName}</span>
          </span>
        }
        desc={`${student.admissionNo || 'Active'} · ${student.parentName || ''} (${student.parentPhone || ''}) · ${student.hoursPerDay || 1} hrs/day`}
        actions={
          <span className={p.btnRow}>
            <Button size="sm" block={false} variant="outline" onClick={() => navigate('/students')}>
              <IconArrowLeft size={16} /> Back to Students
            </Button>
            <Button size="sm" block={false} onClick={() => navigate('/sessions')}>
              <IconCalendarTime size={16} /> Session Calendar
            </Button>
          </span>
        }
      />

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: 'overview', label: 'Overview' },
          { value: 'enrolments', label: `Enrolments (${enrolments.length})` },
          { value: 'schedule', label: `Schedule (${slots.length})` },
        ]}
      />

      {tab === 'overview' ? (
        <div className={p.half} style={{ marginTop: 14 }}>
          <div className={p.panel}>
            <h3 className={p.pTitle}>Admission &amp; Parent Details</h3>
            <div className={p.kv}><span>Admission No</span><b>{student.admissionNo || '—'}</b></div>
            <div className={p.kv}><span>Status</span><Badge tone="green">{student.status || 'active'}</Badge></div>
            <div className={p.kv}><span>Parent</span><b>{student.parentName || '—'} · {student.parentPhone || ''}</b></div>
            <div className={p.kv}><span>Plan</span><b>{student.hoursPerDay || 1} hrs / day</b></div>
            <div className={p.kv}><span>Admitted On</span><b>{student.admittedOn ? formatDate(student.admittedOn) : '—'}</b></div>
          </div>

          <div className={p.panel}>
            <h3 className={p.pTitle}>Access Notice</h3>
            <p className={p.muted} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <IconLock size={16} /> Health intake records and fee/payment ledgers are restricted to Super Admin &amp; assigned therapists.
            </p>
          </div>
        </div>
      ) : null}

      {tab === 'enrolments' ? (
        <div style={{ marginTop: 14 }}>
          <DataTable q={{ status: 'ready' }} columns={enrolmentCols} rows={enrolments} empty="No enrolments yet" />
        </div>
      ) : null}

      {tab === 'schedule' ? (
        <div style={{ marginTop: 14 }}>
          <DataTable q={{ status: 'ready' }} columns={slotCols} rows={slots} empty="No weekly session slots yet" />
        </div>
      ) : null}
    </>
  );
}

export default FD04Student360;
