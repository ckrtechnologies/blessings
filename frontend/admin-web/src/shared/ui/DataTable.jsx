import { useMemo, useState } from 'react';
import { IconArrowDown, IconArrowUp, IconDownload, IconPrinter, IconSearch } from '@tabler/icons-react';
import s from './DataTable.module.css';

function exportToCsv(filename, columns, rows) {
  const header = columns.map((c) => `"${c.label}"`).join(',');
  const lines = rows.map((row) =>
    columns
      .map((c) => {
        const val = typeof c.exportValue === 'function' ? c.exportValue(row) : row[c.key] ?? '';
        return `"${String(val).replace(/"/g, '""')}"`;
      })
      .join(',')
  );
  const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function DataTable({
  columns,
  rows = [],
  rowKey = 'id',
  exportName = 'blessings-export',
  searchPlaceholder = 'Search table…',
  onRowClick,
  emptyText = 'No matching records found.',
}) {
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState('');
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      columns.some((c) =>
        String(c.exportValue ? c.exportValue(r) : r[c.key] ?? '')
          .toLowerCase()
          .includes(q)
      )
    );
  }, [rows, query, columns]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    const copy = [...filtered];
    copy.sort((a, b) => {
      const av = a[sortKey] ?? '';
      const bv = b[sortKey] ?? '';
      if (av === bv) return 0;
      const cmp = typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv));
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [filtered, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  return (
    <div className={s.wrap}>
      <div className={s.toolbar}>
        <div className={s.searchBox}>
          <IconSearch size={16} stroke={1.75} color="var(--text-muted)" />
          <input
            className={s.searchInput}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={searchPlaceholder}
          />
        </div>
        <div className={s.actions}>
          <button type="button" className={s.toolBtn} onClick={() => exportToCsv(exportName, columns, sorted)}>
            <IconDownload size={15} stroke={1.75} /> Export CSV
          </button>
          <button type="button" className={s.toolBtn} onClick={() => window.print()}>
            <IconPrinter size={15} stroke={1.75} /> Export PDF
          </button>
        </div>
      </div>

      <div className={s.scroll}>
        <table className={s.table}>
          <thead className={s.thead}>
            <tr>
              {columns.map((col) => (
                <th key={col.key} className={s.th} onClick={() => toggleSort(col.key)}>
                  <span className={s.thInner}>
                    {col.label}
                    {sortKey === col.key &&
                      (sortDir === 'asc' ? <IconArrowUp size={13} color="#fff" /> : <IconArrowDown size={13} color="#fff" />)}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paged.length === 0 ? (
              <tr>
                <td className={s.empty} colSpan={columns.length}>
                  {emptyText}
                </td>
              </tr>
            ) : (
              paged.map((row) => (
                <tr
                  key={row[rowKey]}
                  className={s.tr}
                  style={onRowClick ? { cursor: 'pointer' } : undefined}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                >
                  {columns.map((col) => (
                    <td key={col.key} className={s.td}>
                      {col.render ? col.render(row) : row[col.key] ?? '—'}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className={s.footer}>
        <span>
          Showing {paged.length} of {sorted.length} records
        </span>
        <div className={s.pager}>
          <span>Rows:</span>
          {[10, 25, 50, 100, 200].map((size) => (
            <button
              key={size}
              type="button"
              className={s.toolBtn}
              style={pageSize === size ? { borderColor: 'var(--action-primary)', color: 'var(--action-primary)' } : undefined}
              onClick={() => {
                setPageSize(size);
                setPage(1);
              }}
            >
              {size}
            </button>
          ))}
          <button
            type="button"
            className={s.toolBtn}
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Prev
          </button>
          <span>
            {safePage} / {totalPages}
          </span>
          <button
            type="button"
            className={s.toolBtn}
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}

export default DataTable;
