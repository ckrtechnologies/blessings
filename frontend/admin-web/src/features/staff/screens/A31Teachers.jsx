import { useMemo, useState } from 'react';
import { IconLayoutGrid, IconList, IconPlus, IconSearch } from '@tabler/icons-react';
import { Avatar, Badge, Button, Chip, StateView } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import DataTable from '@shared/web/DataTable';
import { useGetStudentsQuery, useGetTeachersQuery } from '../../../store/adminApi';
import useGo from '../../../hooks/useGo';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-31', title: 'Teachers', path: 'teachers', section: 'Staff', states: ['default', 'loading', 'error'] };

export default function A31Teachers() {
  const go = useGo();
  const toast = useToast();
  const [term, setTerm] = useState('');
  const [status, setStatus] = useState('active');
  const [viewMode, setViewMode] = useState('grid');

  const thQ = useGetTeachersQuery();
  const stQ = useGetStudentsQuery();

  const studentCounts = useMemo(() => {
    const counts = new Map();
    const students = Array.isArray(stQ.data) ? stQ.data : stQ.data?.items || [];
    for (const st of students) {
      if (st.status !== 'active') continue;
      const seen = new Set();
      for (const e of st.enrolments || []) {
        if (e.therapistId && !seen.has(e.therapistId)) {
          seen.add(e.therapistId);
          counts.set(e.therapistId, (counts.get(e.therapistId) || 0) + 1);
        }
      }
    }
    return counts;
  }, [stQ.data]);

  const rows = useMemo(() => {
    const list = Array.isArray(thQ.data) ? thQ.data : thQ.data?.items || [];
    const q = term.trim().toLowerCase();
    return list
      .map((t) => ({ ...t, studentCount: studentCounts.get(t.id) || 0 }))
      .filter((t) => {
        if (status !== 'all' && t.status !== status) return false;
        if (q) {
          const hay = `${t.name || ''} ${t.empCode || ''} ${t.speciality || ''} ${t.mobile || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [thQ.data, studentCounts, status, term]);

  const hdrs = ['S.No', 'Code', 'Name', 'Mobile', 'Speciality', 'Shift', 'Students', 'Status'];
  const rws = rows.map((t, i) => [i + 1, t.empCode || '—', t.name, t.mobile, t.speciality || '—', t.shift || '—', t.studentCount, t.status]);

  const toolbar = (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', width: '100%' }}>
      <Button size="sm" block={false} onClick={() => go('staff')}>
        <IconPlus size={15} />Manage / Add Teacher
      </Button>
      <label className={s.search}>
        <IconSearch size={16} />
        <input placeholder="Search teacher, speciality or code…" value={term} onChange={(e) => setTerm(e.target.value)} />
      </label>
      {[
        ['active', 'Active'],
        ['inactive', 'Inactive'],
        ['all', 'All'],
      ].map(([val, lbl]) => (
        <Chip key={val} active={status === val} onClick={() => setStatus(val)}>{lbl}</Chip>
      ))}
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
        <div className={s.panel} style={{ flex: 'none', padding: '10px 14px' }}>{toolbar}</div>
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
          <StateView q={thQ} rows={6}>
            {() =>
              rows.length === 0 ? (
                <div className={s.panel}><p className={s.muted} style={{ margin: 0 }}>No teachers match the filter.</p></div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 12 }}>
                  {rows.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => go(`staff-360/${t.id}`)}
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
                      <Avatar id={t.avatarUrl || t.id} name={t.name} size="lg" ring />
                      <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--color-text-primary)' }}>{t.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>{t.speciality || 'Therapist'}</div>
                      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text-brand)' }}>{t.studentCount} students</div>
                      <Badge tone={t.status === 'active' ? 'success' : 'neutral'}>{t.status}</Badge>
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
    <DataTable
      q={thQ}
      rows={rows}
      title={`Teachers (${rows.length})`}
      onRow={(t) => go(`staff-360/${t.id}`)}
      columns={[
        { key: 'sno', label: 'S.No', sort: false, render: (_r, i) => i + 1 },
        {
          key: 'name',
          label: 'Teacher',
          sortValue: (t) => t.name || '',
          render: (t) => (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <Avatar id={t.avatarUrl || t.id} name={t.name} size="xs" />
              <b>{t.name}</b>
            </span>
          ),
        },
        { key: 'empCode', label: 'Code', render: (t) => t.empCode || '—' },
        { key: 'mobile', label: 'Mobile', render: (t) => t.mobile },
        { key: 'speciality', label: 'Speciality', render: (t) => t.speciality || '—' },
        { key: 'studentCount', label: 'Students', num: true, render: (t) => <b>{t.studentCount}</b> },
        { key: 'status', label: 'Status', render: (t) => <Badge tone={t.status === 'active' ? 'success' : 'neutral'}>{t.status}</Badge> },
        {
          key: 'actions',
          label: 'Action',
          sort: false,
          render: (t) => <Button size="xs" block={false} onClick={(ev) => { ev.stopPropagation(); go(`staff-360/${t.id}`); }}>Teacher 360</Button>,
        },
      ]}
      toolbar={toolbar}
      empty="No teachers found"
      onExportCsv={() => { exportExcel('blessings-teachers.csv', hdrs, rws); toast('Exported teachers to CSV'); }}
      onExportPdf={() => { if (!exportPdf('Blessings — Teachers', hdrs, rws)) toast.error('Allow popups to export PDF'); }}
    />
  );
}
