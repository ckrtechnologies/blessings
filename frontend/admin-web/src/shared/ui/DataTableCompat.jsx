import { useMemo, useState } from 'react';
import { IconSearch } from '@tabler/icons-react';
import ProtoDataTable from '../web/DataTable';
import { exportExcel, exportPdf } from '../utils/exportData';
import p from '../web/page.module.css';

export default function DataTableCompat({
  q,
  loading,
  columns = [],
  rows = [],
  onRow,
  onRowClick,
  exportName,
  exportFilename,
  searchPlaceholder,
  toolbar,
  onExportCsv,
  onExportPdf,
  empty,
  emptyText,
  activeFilterCount = 0,
  ...rest
}) {
  const [term, setTerm] = useState('');

  const filteredRows = useMemo(() => {
    if (!term || toolbar) return rows || [];
    const low = term.toLowerCase();
    return (rows || []).filter((r) =>
      columns.some((c) => String(r?.[c.key] ?? '').toLowerCase().includes(low))
    );
  }, [rows, term, toolbar, columns]);

  const resolvedQ = q || (loading ? { status: 'loading' } : { status: 'ready' });
  const headers = columns.map((c) => c.label);
  const csvRows = filteredRows.map((r) => columns.map((c) => r?.[c.key] ?? ''));
  const fileBase = (exportFilename || exportName || 'blessings-export').replace(/\.csv$/i, '');

  const handleCsv =
    onExportCsv ||
    (() => exportExcel(`${fileBase}.csv`, headers, csvRows));

  const handlePdf =
    onExportPdf ||
    (() => exportPdf(fileBase, headers, csvRows));

  const resolvedToolbar =
    toolbar ||
    (searchPlaceholder ? (
      <label className={p.search}>
        <IconSearch size={18} />
        <input
          placeholder={searchPlaceholder}
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
      </label>
    ) : undefined);

  return (
    <ProtoDataTable
      q={resolvedQ}
      columns={columns}
      rows={filteredRows}
      onRow={onRow || onRowClick}
      empty={empty || 'No records yet'}
      emptyText={emptyText}
      toolbar={resolvedToolbar}
      onExportCsv={handleCsv}
      onExportPdf={handlePdf}
      activeFilterCount={activeFilterCount || (term ? 1 : 0)}
      {...rest}
    />
  );
}
