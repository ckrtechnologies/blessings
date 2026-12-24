import { useMemo, useState } from 'react';
import { IconCalendarOff, IconChevronLeft, IconChevronRight, IconEdit, IconPlus, IconSearch, IconTrash } from '@tabler/icons-react';
import { Badge, Button, Chip, Input, Modal } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import p from '@shared/web/page.module.css';

export const meta = { id: 'A-32', title: 'Holiday Calendar', path: 'holidays', section: 'Calendars', states: ['default', 'empty'] };

const CATEGORIES = ['National Holiday', 'Festival', 'Centre Closure', 'Half Day'];
const APPLIES_TO = ['All (Centre Closed)', 'Students & Therapists', 'Staff Only'];
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const pad2 = (n) => String(n).padStart(2, '0');

export default function A32Holidays() {
  const toast = useToast();
  const { holidays, addHoliday, updateHoliday, deleteHoliday } = useProtoStore();

  const [viewYear, setViewYear] = useState(2026);
  const [viewMonth, setViewMonth] = useState(11); // 0-indexed (11 = Dec 2026)
  const [catFilter, setCatFilter] = useState('All');
  const [term, setTerm] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [category, setCategory] = useState('Festival');
  const [appliesTo, setAppliesTo] = useState('All (Centre Closed)');
  const [note, setNote] = useState('');

  const q = useMockQuery(() => holidays || [], [holidays]);

  const rows = useMemo(() => {
    return (q.data || []).filter((h) => {
      if (catFilter !== 'All' && h.category !== catFilter) return false;
      if (term && !(h.name + (h.category || '') + (h.note || '') + (h.date || '')).toLowerCase().includes(term.toLowerCase())) return false;
      return true;
    });
  }, [q.data, catFilter, term]);

  const monthLabel = useMemo(
    () => new Date(viewYear, viewMonth, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
    [viewYear, viewMonth]
  );

  const monthCells = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const startOffset = (first.getDay() + 6) % 7; // Mon=0 .. Sun=6
    const cells = [];
    for (let i = 0; i < startOffset; i++) cells.push({ empty: true, key: `e-${i}` });
    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${viewYear}-${pad2(viewMonth + 1)}-${pad2(day)}`;
      const dayHolidays = (holidays || []).filter((h) => h.date === iso);
      const isSunday = new Date(viewYear, viewMonth, day).getDay() === 0;
      cells.push({ empty: false, day, iso, dayHolidays, isSunday, key: iso });
    }
    return cells;
  }, [viewYear, viewMonth, holidays]);

  const prevMonth = () => {
    if (viewMonth === 0) { setViewYear((y) => y - 1); setViewMonth(11); }
    else setViewMonth((m) => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewYear((y) => y + 1); setViewMonth(0); }
    else setViewMonth((m) => m + 1);
  };

  const openAdd = (presetDate = '') => {
    setEditItem(null);
    setName('');
    setDate(presetDate || new Date().toISOString().slice(0, 10));
    setCategory('Festival');
    setAppliesTo('All (Centre Closed)');
    setNote('');
    setModalOpen(true);
  };

  const openEdit = (h) => {
    setEditItem(h);
    setName(h.name || '');
    setDate(h.date || '');
    setCategory(h.category || 'Festival');
    setAppliesTo(h.appliesTo || 'All (Centre Closed)');
    setNote(h.note || '');
    setModalOpen(true);
  };

  const save = () => {
    if (!name.trim() || !date) return;
    if (editItem) {
      updateHoliday(editItem.id, { name: name.trim(), date, category, appliesTo, note: note.trim() });
      toast(`Updated holiday ${name.trim()}`);
    } else {
      addHoliday({ name: name.trim(), date, category, appliesTo, note: note.trim() });
      toast(`Added holiday ${name.trim()} (${formatDate(date)})`);
    }
    setModalOpen(false);
    setEditItem(null);
  };

  const remove = (h) => {
    deleteHoliday(h.id);
    toast(`Deleted holiday ${h.name}`);
  };

  const exportHeaders = ['S.No', 'Date', 'Holiday', 'Category', 'Applies To', 'Note'];
  const exportRows = rows.map((h, i) => [i + 1, h.date ? formatDate(h.date) : '—', h.name, h.category, h.appliesTo, h.note || '—']);
  const onCsv = () => { exportExcel('blessings-holidays.csv', exportHeaders, exportRows); toast(`Exported ${rows.length} holidays to CSV`); };
  const onPdf = () => { if (!exportPdf('Holiday Calendar', exportHeaders, exportRows)) toast('Allow popups to export PDF'); };
  const activeFilters = (catFilter !== 'All' ? 1 : 0) + (term ? 1 : 0);

  const cols = [
    { key: 'sno', label: 'S.No', sort: false, render: (_h, i) => <span className={p.muted}>{i + 1}</span> },
    { key: 'date', label: 'Date', sortValue: (h) => h.date || '', render: (h) => <b>{h.date ? formatDate(h.date) : '—'}</b> },
    { key: 'name', label: 'Holiday', render: (h) => <b>{h.name}</b> },
    { key: 'category', label: 'Category', render: (h) => <Badge>{h.category}</Badge> },
    { key: 'appliesTo', label: 'Applies To', render: (h) => h.appliesTo || 'All (Centre Closed)' },
    { key: 'note', label: 'Note', render: (h) => h.note || '—' },
    { key: 'act', label: 'Actions', num: true, sort: false, render: (h) => (
      <span className={p.tblActs}>
        <button type="button" className={p.tblBtn} onClick={() => openEdit(h)}><IconEdit size={14} />Edit</button>
        <button type="button" className={p.tblBtn} onClick={() => remove(h)}><IconTrash size={14} />Delete</button>
      </span>
    ) },
  ];

  return (
    <>
      <PageHeader
        title="Holiday Calendar"
        desc="Manage centre holidays, festivals, and closures across OPD, therapy sessions, and staff schedules."
        actions={<Button size="sm" block={false} onClick={() => openAdd()}><IconPlus size={18} />Add holiday</Button>}
      />

      <div className={p.panel} style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, gap: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <IconCalendarOff size={18} />
            <b>{monthLabel}</b>
            <span className={p.muted}>· Click any date to add a holiday</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Button size="sm" block={false} variant="outline" onClick={prevMonth}><IconChevronLeft size={16} /></Button>
            <Button size="sm" block={false} variant="outline" onClick={() => { setViewYear(2026); setViewMonth(11); }}>Dec 2026</Button>
            <Button size="sm" block={false} variant="outline" onClick={nextMonth}><IconChevronRight size={16} /></Button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 6 }}>
          {WEEKDAYS.map((wd) => (
            <div key={wd} style={{ fontSize: 12, fontWeight: 700, padding: '4px 6px', color: wd === 'Sun' ? '#DC2626' : '#64748B' }}>{wd}</div>
          ))}
          {monthCells.map((cell) => {
            if (cell.empty) return <div key={cell.key} style={{ minHeight: 68 }} />;
            const hasHoliday = cell.dayHolidays.length > 0;
            return (
              <button
                key={cell.key}
                type="button"
                onClick={() => (hasHoliday ? openEdit(cell.dayHolidays[0]) : openAdd(cell.iso))}
                style={{
                  minHeight: 68,
                  padding: 6,
                  borderRadius: 8,
                  border: hasHoliday ? '1.5px solid #DC2626' : '1px solid #E2E8F0',
                  background: hasHoliday ? '#FEF2F2' : cell.isSunday ? '#F8FAFC' : '#FFFFFF',
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                <span style={{ fontSize: 12, fontWeight: 700, color: hasHoliday || cell.isSunday ? '#DC2626' : '#0F172A' }}>{cell.day}</span>
                {cell.dayHolidays.map((h) => (
                  <span key={h.id} style={{ fontSize: 11, fontWeight: 600, color: '#991B1B', background: '#FEE2E2', borderRadius: 4, padding: '2px 5px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {h.name}
                  </span>
                ))}
                {!hasHoliday && cell.isSunday && (
                  <span style={{ fontSize: 10, color: '#94A3B8' }}>Weekly off</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <DataTable
        q={q}
        columns={cols}
        rows={rows}
        empty="No holidays added yet"
        emptyText="Click Add holiday or click any date on the calendar above to mark a holiday."
        onExportCsv={onCsv}
        onExportPdf={onPdf}
        activeFilterCount={activeFilters}
        toolbar={
          <>
            <label className={p.search}><IconSearch size={18} /><input placeholder="Search holiday, category or note…" value={term} onChange={(e) => setTerm(e.target.value)} /></label>
            {['All', ...CATEGORIES].map((c) => <Chip key={c} active={catFilter === c} onClick={() => setCatFilter(c)}>{c}</Chip>)}
          </>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditItem(null); }}
        title={editItem ? `Edit Holiday · ${editItem.name}` : 'Add Holiday'}
        width="sm"
        footer={
          <>
            <Button size="sm" block={false} variant="outline" onClick={() => { setModalOpen(false); setEditItem(null); }}>Cancel</Button>
            <Button size="sm" block={false} disabled={!name.trim() || !date} onClick={save}>{editItem ? 'Save changes' : 'Add holiday'}</Button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Input label="Holiday name *" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Republic Day / Holi / Diwali" />
          <Input label="Date *" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <SearchSelect label="Category" value={category} onChange={setCategory} options={CATEGORIES.map((c) => ({ value: c, label: c }))} />
          <SearchSelect label="Applies to" value={appliesTo} onChange={setAppliesTo} options={APPLIES_TO.map((a) => ({ value: a, label: a }))} />
          <Input label="Note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Centre closed · no OPD or therapy sessions" />
        </div>
      </Modal>
    </>
  );
}
