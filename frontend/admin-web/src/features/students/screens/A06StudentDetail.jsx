// A-06 Student 360 — matches prototype/admin-panel/features/students/screens/A06StudentDetail.jsx
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { IconArrowLeft, IconCash, IconDeviceFloppy, IconPlus, IconTrash } from '@tabler/icons-react';
import { Badge, Button, DataTable, Input, SearchableSelect } from '../../../shared/ui/index.js';
import { formatDate, formatINR, monthLabel } from '../../../shared/utils/format.js';
import {
  useGetStudentDetailQuery,
  useGetStudentLedgerQuery,
  useGetTherapistsQuery,
  useGetTherapyTypesQuery,
  useReplaceEnrolmentsMutation,
  useUpdateStudentMutation,
} from '../api.js';

export default function A06StudentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const [msg, setMsg] = useState('');

  const { data: detailRes, isLoading, isError, refetch } = useGetStudentDetailQuery(id);
  const { data: ledgerRes } = useGetStudentLedgerQuery(id);
  const { data: ttRes } = useGetTherapyTypesQuery();
  const { data: thRes } = useGetTherapistsQuery();

  const [updateStudent, { isLoading: savingPlan }] = useUpdateStudentMutation();
  const [replaceEnrolments, { isLoading: savingAlloc }] = useReplaceEnrolmentsMutation();

  const student = detailRes?.data;
  const ledger = ledgerRes?.data;
  const therapyTypes = (ttRes?.data || []).map((t) => ({ value: t.id, label: t.name }));
  const therapists = (thRes?.data || []).map((t) => ({ value: t.id, label: t.name }));

  const [hoursPerDay, setHoursPerDay] = useState('1');
  const [discountRupees, setDiscountRupees] = useState('0');
  const [status, setStatus] = useState('active');
  const [allocRows, setAllocRows] = useState([]);

  useEffect(() => {
    if (student) {
      setHoursPerDay(String(student.plan?.hoursPerDay ?? student.hoursPerDay ?? 1));
      setDiscountRupees(String(Math.round((student.plan?.discountPaise || 0) / 100)));
      setStatus(student.status || 'active');
      setAllocRows(
        (student.enrolments || []).map((e) => ({
          therapyTypeId: e.therapyTypeId,
          therapistId: e.therapistId,
        }))
      );
    }
  }, [student]);

  if (isLoading) return <div style={{ padding: 24 }}>Loading Student 360…</div>;
  if (isError || !student) {
    return (
      <div style={{ padding: 24 }}>
        Unable to load student. <Button onClick={refetch}>Retry</Button>
      </div>
    );
  }

  const savePlan = async () => {
    setMsg('');
    await updateStudent({
      id,
      hoursPerDay: Number(hoursPerDay),
      discountPaise: Math.max(0, Math.round(Number(discountRupees || 0) * 100)),
      status,
    }).unwrap();
    setMsg('Student plan & discount updated.');
  };

  const saveAllocations = async () => {
    setMsg('');
    const valid = allocRows.filter((r) => r.therapyTypeId && r.therapistId);
    await replaceEnrolments({ id, items: valid }).unwrap();
    setMsg('Teacher allocations updated.');
  };

  const feeCols = [
    { key: 'month', label: 'Month', render: (r) => monthLabel(r.month) },
    { key: 'amountPaise', label: 'Fee', render: (r) => formatINR(r.amountPaise) },
    { key: 'paidPaise', label: 'Paid', render: (r) => formatINR(r.paidPaise) },
    { key: 'dueOn', label: 'Due On', render: (r) => formatDate(r.dueOn) },
    { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
  ];

  const cardStyle = {
    background: 'var(--bg-surface)',
    border: '1px solid var(--border)',
    borderRadius: 12,
    padding: 18,
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>
            {student.name} <Badge>{student.status}</Badge>
          </h2>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
            {student.admissionNo} · Admitted {formatDate(student.joinedOn)} · {student.parent?.name} (
            {student.parent?.mobile})
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button variant="secondary" onClick={() => navigate('/students')}>
            <IconArrowLeft size={16} /> Back to Students
          </Button>
          <Button onClick={() => navigate('/record-payment')}>
            <IconCash size={16} /> Record Payment
          </Button>
        </div>
      </div>

      {msg && (
        <div
          style={{
            background: 'var(--success-bg)',
            color: 'var(--success)',
            padding: '10px 14px',
            borderRadius: 8,
            fontWeight: 600,
          }}
        >
          {msg}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {[
          ['overview', 'Overview & Plan'],
          ['intake', 'Intake & Health'],
          ['allocations', `Allocations (${allocRows.length})`],
          ['fees', `Fee Ledger (${(ledger?.fees || []).length})`],
        ].map(([k, label]) => (
          <Button
            key={k}
            variant={tab === k ? 'primary' : 'secondary'}
            onClick={() => setTab(k)}
          >
            {label}
          </Button>
        ))}
      </div>

      {tab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
          <div style={cardStyle}>
            <h3 style={{ margin: 0, fontSize: 15 }}>Student Profile</h3>
            <div>Admission No: <b>{student.admissionNo}</b></div>
            <div>Date of Birth: <b>{formatDate(student.dob)}</b></div>
            <div>Gender: <b>{student.gender}</b></div>
            <div>Address: <b>{student.address || '—'}</b></div>
            <div>Parent ({student.parent?.relation}): <b>{student.parent?.name} · {student.parent?.mobile}</b></div>
          </div>

          <div style={cardStyle}>
            <h3 style={{ margin: 0, fontSize: 15 }}>Plan & Admin-Only Discount</h3>
            <Input
              label="Hours per Day (1 - 6)"
              type="number"
              step="0.5"
              min="1"
              max="6"
              value={hoursPerDay}
              onChange={(e) => setHoursPerDay(e.target.value)}
            />
            <Input
              label="Monthly Discount (₹)"
              type="number"
              min="0"
              value={discountRupees}
              onChange={(e) => setDiscountRupees(e.target.value)}
            />
            <SearchableSelect
              label="Status"
              allLabel="Select status"
              options={[
                { value: 'active', label: 'Active' },
                { value: 'paused', label: 'Paused' },
                { value: 'discharged', label: 'Discharged' },
              ]}
              value={status}
              onChange={(v) => v && setStatus(v)}
            />
            <Button onClick={savePlan} loading={savingPlan}>
              <IconDeviceFloppy size={16} /> Save Plan & Discount
            </Button>
          </div>
        </div>
      )}

      {tab === 'intake' && (
        <div style={cardStyle}>
          <h3 style={{ margin: 0, fontSize: 15 }}>Health & Clinical Intake</h3>
          {student.intake ? (
            <>
              <div>Diagnosis: <b>{student.intake.diagnosis || '—'}</b></div>
              <div>Conditions: <b>{(student.intake.issues || []).join(', ') || 'None'}</b></div>
              <div>Food Allergy: <b>{student.intake.foodAllergyDetails || 'None'}</b></div>
              <div>Medicines: <b>{student.intake.medicines || 'None'}</b></div>
              <div>Consent Signed By: <b>{student.intake.consentBy}</b> ({formatDate(student.intake.consentAt)})</div>
            </>
          ) : (
            <div style={{ color: 'var(--text-muted)' }}>No intake questionnaire recorded yet.</div>
          )}
        </div>
      )}

      {tab === 'allocations' && (
        <div style={cardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0, fontSize: 15 }}>Therapy & Teacher Allocations</h3>
            <Button
              variant="secondary"
              onClick={() => setAllocRows((r) => [...r, { therapyTypeId: '', therapistId: '' }])}
            >
              <IconPlus size={16} /> Add Therapy
            </Button>
          </div>

          {allocRows.map((row, idx) => (
            <div
              key={idx}
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr auto',
                gap: 12,
                alignItems: 'end',
              }}
            >
              <SearchableSelect
                label="Therapy Type"
                allLabel="Select therapy"
                options={therapyTypes}
                value={row.therapyTypeId}
                onChange={(v) =>
                  setAllocRows((list) => list.map((x, i) => (i === idx ? { ...x, therapyTypeId: v } : x)))
                }
              />
              <SearchableSelect
                label="Teacher / Therapist"
                allLabel="Select teacher"
                options={therapists}
                value={row.therapistId}
                onChange={(v) =>
                  setAllocRows((list) => list.map((x, i) => (i === idx ? { ...x, therapistId: v } : x)))
                }
              />
              <Button
                variant="secondary"
                onClick={() => setAllocRows((list) => list.filter((_, i) => i !== idx))}
              >
                <IconTrash size={16} />
              </Button>
            </div>
          ))}

          <div>
            <Button onClick={saveAllocations} loading={savingAlloc}>
              <IconDeviceFloppy size={16} /> Save Allocations
            </Button>
          </div>
        </div>
      )}

      {tab === 'fees' && (
        <DataTable
          columns={feeCols}
          rows={ledger?.fees || []}
          exportName={`ledger-${student.admissionNo}`}
          searchPlaceholder="Search fee month…"
          emptyText="No fee invoices raised yet."
        />
      )}
    </div>
  );
}
