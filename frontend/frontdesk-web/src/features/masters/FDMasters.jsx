// FD-17 Rooms, FD-18 Specialities, FD-10 Fee Slabs — 1:1 prototype PageHeader + DataTable
import { Badge } from '@shared/ui';
import { formatINR } from '@shared/utils/format';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import { useGetFeeSlabsQuery, useGetRoomsQuery, useGetTherapyTypesQuery } from '../deskApi';

export function FD17Rooms() {
  const { data: rooms = [], isLoading, error, refetch } = useGetRoomsQuery();
  const cols = [
    { key: 'name', label: 'Room', render: (r) => <b>{r.name}</b> },
    { key: 'capacity', label: 'Capacity', render: (r) => r.capacity || 1 },
    {
      key: 'active',
      label: 'Status',
      render: (r) => <Badge tone={r.active !== false ? 'green' : 'neutral'}>{r.active !== false ? 'Active' : 'Inactive'}</Badge>,
    },
  ];
  return (
    <>
      <PageHeader title="Rooms" desc="Therapy rooms configured by Super Admin for slot allocation." />
      <DataTable q={{ status: isLoading ? 'loading' : error ? 'error' : 'ready', error, refetch }} columns={cols} rows={rooms} empty="No rooms configured" />
    </>
  );
}

export function FD18Specialities() {
  const { data: types = [], isLoading, error, refetch } = useGetTherapyTypesQuery();
  const cols = [
    { key: 'short', label: 'Code', render: (r) => <Badge>{r.short || r.code || '—'}</Badge> },
    { key: 'name', label: 'Speciality', render: (r) => <b>{r.name}</b> },
    {
      key: 'active',
      label: 'Status',
      render: (r) => <Badge tone={r.active !== false ? 'green' : 'neutral'}>{r.active !== false ? 'Active' : 'Inactive'}</Badge>,
    },
  ];
  return (
    <>
      <PageHeader title="Specialities" desc="Active therapy specialities offered at Blessings Centre." />
      <DataTable q={{ status: isLoading ? 'loading' : error ? 'error' : 'ready', error, refetch }} columns={cols} rows={types} empty="No specialities found" />
    </>
  );
}

export function FD10FeeSlabs() {
  const { data: slabs = [], isLoading, error, refetch } = useGetFeeSlabsQuery();
  const cols = [
    {
      key: 'hours',
      label: 'Daily Plan',
      render: (r) => {
        const hrs = r.hours ?? r.hoursPerDay ?? 1;
        return <b>{hrs} hr{hrs > 1 ? 's' : ''} / day</b>;
      },
    },
    {
      key: 'monthlyPaise',
      label: 'Monthly Fee',
      render: (r) => <b>{formatINR(r.monthlyPaise ?? r.amountPaise ?? 0)}</b>,
    },
  ];
  return (
    <>
      <PageHeader title="Fee Slabs" desc="Standard monthly fee slabs for parent reference (read-only for Front Desk)." />
      <DataTable q={{ status: isLoading ? 'loading' : error ? 'error' : 'ready', error, refetch }} columns={cols} rows={slabs} empty="No fee slabs configured" />
    </>
  );
}
