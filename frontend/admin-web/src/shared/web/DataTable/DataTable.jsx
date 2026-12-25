import { useMemo, useState } from 'react';
import { IconArrowDown, IconArrowsSort, IconArrowUp, IconChevronLeft, IconChevronRight, IconFileSpreadsheet, IconFileTypePdf } from '@tabler/icons-react';
import { Button, StateView } from '../../ui';
import SearchSelect from '../SearchSelect/SearchSelect';
import s from './DataTable.module.css';

const PAGE_SIZES = [10, 25, 50, 100, 200].map((n) => ({ value: n, label: `${n} rows` }));

// CKR 5-Standard Tabular Data Grid: 38px single-line rows, solid #064e3b header, auto-sort, export toolbar, 50-row default pagination.
export default function DataTable({
  q,
  columns,
  rows,
  rowKey,
  onRow,
  pageSize: initialPageSize = 50,
  empty = 'No records yet',
  emptyText,
  toolbar,
  footer,
  onExportCsv,
  onExportPdf,
  activeFilterCount = 0,
}) {
  const [sort, setSort] = useState(null);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const sorted = useMemo(() => {
    if (!rows || !sort) return rows || [];
    const c = columns.find((x) => x.key === sort.key);
    const v = (r) => (c?.sortValue ? c.sortValue(r) : r[c?.key]);
    return [...rows].sort((a, b) => (v(a) > v(b) ? 1 : -1) * sort.dir);
  }, [rows, sort, columns]);

  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, pages - 1);
  const view = sorted.slice(safePage * pageSize, safePage * pageSize + pageSize);

  return (
    <div className={s.card}>
      {(toolbar || onExportCsv || onExportPdf) && (
        <div className={s.toolbar}>
          <div className={s.toolLeft}>{toolbar}</div>
          <div className={s.toolRight}>
            {activeFilterCount > 0 && <span className={s.filterBadge}>{activeFilterCount} filter{activeFilterCount > 1 ? 's' : ''} active</span>}
            {onExportCsv && <Button size="sm" block={false} variant="outline" disabled={!sorted.length} onClick={onExportCsv}><IconFileSpreadsheet size={15} />CSV</Button>}
            {onExportPdf && <Button size="sm" block={false} variant="outline" disabled={!sorted.length} onClick={onExportPdf}><IconFileTypePdf size={15} />PDF</Button>}
          </div>
        </div>
      )}
      <StateView q={q} empty={empty} emptyText={emptyText} rows={6}>{() => (
        sorted.length === 0 ? <div className={s.none}>{activeFilterCount > 0 ? 'No results for these filters.' : (emptyText || empty)}</div> : (
          <>
            <div className={s.scroll}>
              <table className={s.table}>
                <thead><tr>{columns.map((c) => {
                  const isSorted = sort?.key === c.key;
                  const SortIcon = isSorted ? (sort.dir === 1 ? IconArrowUp : IconArrowDown) : IconArrowsSort;
                  const isStickyRight = c.stickyRight || c.key === 'actions' || c.key === 'action';
                  return (
                    <th key={c.key} className={[c.num ? s.num : '', isStickyRight ? s.stickyRightTh : ''].join(' ')} onClick={() => c.sort !== false && setSort({ key: c.key, dir: isSorted ? -sort.dir : 1 })}>
                      <span>{c.headerRender ? c.headerRender(view, sorted) : c.label}{c.sort !== false && <SortIcon size={14} className={s.sortIc} />}</span>
                    </th>
                  );
                })}</tr></thead>
                <tbody>{view.map((r, i) => (
                  <tr key={rowKey ? rowKey(r, safePage * pageSize + i) : (r.id || r.no || i)} onClick={onRow ? () => onRow(r) : undefined} className={[s.row, onRow ? s.click : ''].join(' ')}>
                    {columns.map((c) => {
                      const isStickyRight = c.stickyRight || c.key === 'actions' || c.key === 'action';
                      return <td key={c.key} className={[c.num ? s.num : '', isStickyRight ? s.stickyRightTd : ''].join(' ')} data-label={c.label}>{c.render ? c.render(r, safePage * pageSize + i) : r[c.key]}</td>;
                    })}
                  </tr>
                ))}</tbody>
              </table>
            </div>
            <div className={s.pager}>
              <span>Showing {safePage * pageSize + 1}–{Math.min(sorted.length, (safePage + 1) * pageSize)} of {sorted.length}</span>
              {footer}
              <span className={s.pbtns}>
                <SearchSelect compact options={PAGE_SIZES} value={pageSize} onChange={(v) => { setPageSize(Number(v)); setPage(0); }} searchPlaceholder="Rows…" />
                <button disabled={safePage === 0} onClick={() => setPage(safePage - 1)} aria-label="Previous page"><IconChevronLeft size={18} /></button>
                <b>{safePage + 1} / {pages}</b>
                <button disabled={safePage >= pages - 1} onClick={() => setPage(safePage + 1)} aria-label="Next page"><IconChevronRight size={18} /></button>
              </span>
            </div>
          </>
        )
      )}</StateView>
    </div>
  );
}
