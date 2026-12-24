// A-24 OPD & PTM Calendar — matches prototype/admin-panel/features/appointments/screens/A24Appointments.jsx
import { useMemo, useState } from 'react';
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import { Badge, Button, DataTable, SearchableSelect } from '../../../shared/ui/index.js';
import { formatDate } from '../../../shared/utils/format.js';
import { useGetAppointmentsQuery, usePatchAppointmentMutation } from '../api.js';

function getDateBounds(view, anchorIso) {
  const [y, m, d] = anchorIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const toIso = (x) =>
    `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;

  if (view === 'Day') return { from: anchorIso, to: anchorIso, label: formatDate(anchorIso) };
  if (view === 'Week') {
    const wd = dt.getDay();
    const mon = new Date(dt);
    mon.setDate(dt.getDate() + (wd === 0 ? -6 : 1 - wd));
    const sat = new Date(mon);
    sat.setDate(mon.getDate() + 5);
    return { from: toIso(mon), to: toIso(sat), label: `${formatDate(toIso(mon))} – ${formatDate(toIso(sat))}` };
  }
  if (view === 'Month') {
    const first = new Date(y, m - 1, 1);
    const last = new Date(y, m, 0);
    return {
      from: toIso(first),
      to: toIso(last),
      label: first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
    };
  }
  return { from: `${y}-01-01`, to: `${y}-12-31`, label: String(y) };
}

export default function A24Appointments() {
  const [view, setView] = useState('Week');
  const [anchor, setAnchor] = useState(new Date().toISOString().slice(0, 10));
  const [kindFilter, setKindFilter] = useState('');

  const bounds = useMemo(() => getDateBounds(view, anchor), [view, anchor]);
  const { data, isLoading, isError, refetch } = useGetAppointmentsQuery({
    from: bounds.from,
    to: bounds.to,
    kind: kindFilter || undefined,
  });
  const [patchAppointment, { isLoading: updating }] = usePatchAppointmentMutation();

  const shiftAnchor = (dir) => {
    const [y, m, d] = anchor.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    if (view === 'Day') dt.setDate(dt.getDate() + dir);
    else if (view === 'Week') dt.setDate(dt.getDate() + dir * 7);
    else if (view === 'Month') dt.setMonth(dt.getMonth() + dir);
    else dt.setFullYear(dt.getFullYear() + dir);
    setAnchor(
      `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
    );
  };

  const rows = data?.data || [];

  const columns = [
    { key: 'code', label: 'ID' },
    {
      key: 'kind',
      label: 'Type',
      render: (r) => <Badge tone={r.kind === 'ptm' ? 'warning' : 'info'}>{String(r.kind).toUpperCase()}</Badge>,
    },
    {
      key: 'startsAt',
      label: 'Date & Time',
      render: (r) =>
        new Date(r.startsAt).toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
          timeZone: 'Asia/Kolkata',
        }),
    },
    { key: 'childName', label: 'Child', render: (r) => <strong>{r.childName || 'Registered Student'}</strong> },
    { key: 'parentName', label: 'Parent' },
    { key: 'mobile', label: 'Mobile' },
    { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) =>
        r.status === 'booked' || r.status === 'arrived' ? (
          <div style={{ display: 'flex', gap: 6 }}>
            <Button
              variant="secondary"
              style={{ height: 28, padding: '0 8px', fontSize: 11 }}
              disabled={updating}
              onClick={(e) => {
                e.stopPropagation();
                patchAppointment({ id: r.id, status: 'attended' });
              }}
            >
              Attended
            </Button>
            <Button
              variant="secondary"
              style={{ height: 28, padding: '0 8px', fontSize: 11 }}
              disabled={updating}
              onClick={(e) => {
                e.stopPropagation();
                patchAppointment({ id: r.id, status: 'cancelled' });
              }}
            >
              Cancel
            </Button>
          </div>
        ) : (
          '—'
        ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {['Day', 'Week', 'Month', 'Year'].map((v) => (
            <Button
              key={v}
              variant={view === v ? 'primary' : 'secondary'}
              onClick={() => setView(v)}
            >
              {v}
            </Button>
          ))}
          <Button variant="secondary" onClick={() => shiftAnchor(-1)}>
            <IconChevronLeft size={16} />
          </Button>
          <Button variant="secondary" onClick={() => setAnchor(new Date().toISOString().slice(0, 10))}>
            Today
          </Button>
          <Button variant="secondary" onClick={() => shiftAnchor(1)}>
            <IconChevronRight size={16} />
          </Button>
          <strong style={{ marginLeft: 8 }}>{bounds.label}</strong>
        </div>

        <div style={{ width: 200 }}>
          <SearchableSelect
            label="Calendar Type"
            allLabel="All (OPD + PTM)"
            options={[
              { value: 'opd', label: 'OPD Only' },
              { value: 'ptm', label: 'PTM Only' },
            ]}
            value={kindFilter}
            onChange={setKindFilter}
          />
        </div>
      </div>

      {isError && (
        <div style={{ padding: 20 }}>
          Unable to load appointments. <Button onClick={refetch}>Retry</Button>
        </div>
      )}

      {isLoading ? (
        <div style={{ padding: 24 }}>Loading OPD & PTM calendar…</div>
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          exportName="blessings-opd-ptm"
          searchPlaceholder="Search child, parent, mobile, or code…"
          emptyText="No OPD or PTM appointments in this window."
        />
      )}
    </div>
  );
}
