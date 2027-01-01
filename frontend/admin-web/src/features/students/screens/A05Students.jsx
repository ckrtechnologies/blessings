import { useMemo, useState } from 'react';
import { IconFilter, IconLayoutGrid, IconList, IconRotate, IconSearch } from '@tabler/icons-react';
import { Avatar, Badge, Button, Chip, StateView } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import DataTable from '@shared/web/DataTable';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import { useGetFeeSlabsQuery, useGetStudentsQuery, useGetTeachersQuery, useGetTherapyTypesQuery } from '../../../store/adminApi';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-05', title: 'Students', path: 'students', section: 'Students', states: ['default', 'loading', 'error'] };

function calcAge(dob) {
  if (!dob) return '—';
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return '—';
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const mDiff = now.getMonth() - d.getMonth();
  if (mDiff < 0 || (mDiff === 0 && now.getDate() < d.getDate())) age -= 1;
  return Math.max(0, age);
}

export default function A05Students() {
  const go = useGo();
  const toast = useToast();
  const [term, setTerm] = useState('');
  const [status, setStatus] = useState('active');
  const [therapyFilter, setTherapyFilter] = useState('all');
  const [teacherFilter, setTeacherFilter] = useState('all');
  const [planFilter, setPlanFilter] = useState('all');
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [viewMode, setViewMode] = useState('list');

  const stQ = useGetStudentsQuery();
  const spQ = useGetTherapyTypesQuery();
  const thQ = useGetTeachersQuery();
  const slabsQ = useGetFeeSlabsQuery();

  const therapies = Array.isArray(spQ.data) ? spQ.data : spQ.data?.items || [];
  const teachers = Array.isArray(thQ.data) ? thQ.data : thQ.data?.items || [];
  const slabs = Array.isArray(slabsQ.data) ? slabsQ.data : slabsQ.data?.items || [];

  const rows = useMemo(() => {
    const list = Array.isArray(stQ.data) ? stQ.data : stQ.data?.items || [];
    const q = term.trim().toLowerCase();
    return list
      .map((st) => {
        const age = st.age ?? calcAge(st.dob);
        const enr = (st.enrolments || [])
          .map((e) => `${e.therapyName || e.therapy || ''}${e.therapistName ? ` · ${e.therapistName}` : ''}`)
          .filter(Boolean)
          .join(', ');
        return { ...st, age, enrSummary: enr || '—' };
      })
      .filter((st) => {
        if (status !== 'all' && st.status !== status) return false;
        if (therapyFilter !== 'all') {
          const hasSp = (st.enrolments || []).some((e) => e.therapyTypeId === therapyFilter || e.therapyName === therapyFilter);
          if (!hasSp) return false;
        }
        if (teacherFilter !== 'all') {
          const hasTh = (st.enrolments || []).some((e) => e.therapistId === teacherFilter);
          if (!hasTh) return false;
        }
        if (planFilter !== 'all' && Number(st.hoursPerDay) !== Number(planFilter)) return false;
        if (q) {
          const hay = `${st.name || ''} ${st.admissionNo || ''} ${st.parentName || ''} ${st.parentMobile || ''} ${st.enrSummary}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [stQ.data, status, therapyFilter, teacherFilter, planFilter, term]);

  const activeFilterCount =
    (term.trim() ? 1 : 0) +
    (status !== 'active' ? 1 : 0) +
    (therapyFilter !== 'all' ? 1 : 0) +
    (teacherFilter !== 'all' ? 1 : 0) +
    (planFilter !== 'all' ? 1 : 0);

  const resetFilters = () => {
    setTerm('');
    setStatus('active');
    setTherapyFilter('all');
    setTeacherFilter('all');
    setPlanFilter('all');
  };

  const hdrs = ['S.No', 'Adm No', 'Student', 'Age', 'Parent', 'Mobile', 'Plan', 'Joined', 'Status'];
  const rws = rows.map((st, i) => [
    i + 1,
    st.admissionNo,
    st.name,
    st.age,
    st.parentName || '—',
    st.parentMobile || '—',
    `${st.hoursPerDay} hrs/day`,
    formatDate(st.joinedOn),
    st.status,
  ]);

  const filterPanel = filtersOpen && (
    <div
      className={s.panel}
      style={{
        flex: 'none',
        padding: '10px 14px',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        flexWrap: 'wrap',
      }}
    >
      <div style={{ width: 185 }}>
        <SearchSelect
          compact
          allowAll
          allLabel="All Therapies"
          value={therapyFilter}
          onChange={setTherapyFilter}
          options={therapies.map((sp) => ({ value: sp.id, label: sp.name }))}
          searchPlaceholder="Filter therapy…"
        />
      </div>
      <div style={{ width: 195 }}>
        <SearchSelect
          compact
          allowAll
          allLabel="All Teachers"
          value={teacherFilter}
          onChange={setTeacherFilter}
          options={teachers.map((t) => ({ value: t.id, label: t.name, sub: t.speciality }))}
          searchPlaceholder="Filter teacher…"
        />
      </div>
      <div style={{ width: 165 }}>
        <SearchSelect
          compact
          allowAll
          allLabel="All Plans"
          value={planFilter}
          onChange={setPlanFilter}
          options={slabs.map((sl) => ({ value: String(Number(sl.hours)), label: `${Number(sl.hours)} hrs/day` }))}
          searchPlaceholder="Filter plan…"
        />
      </div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
        {[
          ['active', 'Active'],
          ['paused', 'Paused'],
          ['discharged', 'Discharged'],
          ['all', 'All'],
        ].map(([val, lbl]) => (
          <Chip key={val} active={status === val} onClick={() => setStatus(val)}>{lbl}</Chip>
        ))}
      </div>
      {activeFilterCount > 0 && (
        <Button size="xs" block={false} variant="outline" onClick={resetFilters}>
          <IconRotate size={13} />Reset
        </Button>
      )}
    </div>
  );

  const toolbar = (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', width: '100%' }}>
      <Badge>View only</Badge>
      <label className={s.search}>
        <IconSearch size={16} />
        <input placeholder="Name, adm no, parent or therapy…" value={term} onChange={(e) => setTerm(e.target.value)} />
      </label>
      <Button size="xs" block={false} variant="outline" onClick={() => setFiltersOpen((v) => !v)}>
        <IconFilter size={14} />{filtersOpen ? 'Hide Filters' : `Filters${activeFilterCount ? ` (${activeFilterCount})` : ''}`}
      </Button>
      <span style={{ marginLeft: 'auto', display: 'inline-flex', gap: 4 }}>
        <Button size="xs" block={false} variant={viewMode === 'grid' ? 'primary' : 'outline'} onClick={() => setViewMode('grid')}>
          <IconLayoutGrid size={14} />Grid
        </Button>
        <Button size="xs" block={false} variant={viewMode === 'list' ? 'primary' : 'outline'} onClick={() => setViewMode('list')}>
          <IconList size={14} />List
        </Button>
      </span>
    </div>
  );

  if (viewMode === 'grid') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: '1 1 0%', minHeight: 0 }}>
        {filterPanel}
        <div className={s.panel} style={{ flex: 'none', padding: '10px 14px' }}>{toolbar}</div>
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
          <StateView q={stQ} rows={6}>
            {() =>
              rows.length === 0 ? (
                <div className={s.panel}><p className={s.muted} style={{ margin: 0 }}>No students match the filter.</p></div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 12 }}>
                  {rows.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => go(`student/${st.id}`)}
                      style={{
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--color-bg-surface)',
                        padding: 14,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        textAlign: 'center',
                        gap: 8,
                        cursor: 'pointer',
                      }}
                    >
                      <Avatar id={st.avatarUrl || st.id} name={st.name} size="lg" ring />
                      <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--color-text-primary)' }}>{st.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                        {st.age} yrs · {st.hoursPerDay} hrs/day
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--color-text-muted)', lineHeight: 1.35 }}>{st.enrSummary}</div>
                      <Badge tone={st.status === 'active' ? 'success' : 'neutral'}>{st.status}</Badge>
                    </button>
                  ))}
                </div>
              )
            }
          </StateView>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1, minHeight: 0 }}>
      {filterPanel}
      <DataTable
        q={stQ}
        rows={rows}
        title={`Students (${rows.length})`}
        activeFilterCount={activeFilterCount}
        onRow={(st) => go(`student/${st.id}`)}
        columns={[
          { key: 'sno', label: 'S.No', sort: false, render: (_r, i) => i + 1 },
          {
            key: 'name',
            label: 'Student',
            sortValue: (st) => st.name || '',
            render: (st) => (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Avatar id={st.avatarUrl || st.id} name={st.name} size="xs" />
                <span><b>{st.name}</b> <span className={s.muted}>· {st.age}y</span></span>
              </span>
            ),
          },
          { key: 'admissionNo', label: 'Adm No', sortValue: (st) => st.admissionNo || '', render: (st) => st.admissionNo },
          { key: 'parentName', label: 'Parent', sortValue: (st) => st.parentName || '', render: (st) => st.parentName || '—' },
          { key: 'enrSummary', label: 'Therapy · Teacher', render: (st) => st.enrSummary },
          { key: 'hoursPerDay', label: 'Plan', render: (st) => `${st.hoursPerDay} hrs/day` },
          { key: 'joinedOn', label: 'Joined', sortValue: (st) => st.joinedOn || '', render: (st) => formatDate(st.joinedOn) },
          { key: 'status', label: 'Status', render: (st) => <Badge tone={st.status === 'active' ? 'success' : 'neutral'}>{st.status}</Badge> },
          {
            key: 'actions',
            label: 'Actions',
            sort: false,
            render: (st) => (
              <Button size="xs" block={false} onClick={(ev) => { ev.stopPropagation(); go(`student/${st.id}`); }}>
                Student 360
              </Button>
            ),
          },
        ]}
        toolbar={toolbar}
        empty="No students found"
        onExportCsv={() => { exportExcel('blessings-students.csv', hdrs, rws); toast('Exported students to CSV'); }}
        onExportPdf={() => { if (!exportPdf('Blessings — Students', hdrs, rws)) toast.error('Allow popups to export PDF'); }}
      />
    </div>
  );
}
