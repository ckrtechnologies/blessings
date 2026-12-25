import { IconEye } from '@tabler/icons-react';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { formatINR } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import p from '@shared/web/page.module.css';
import d from '../../desk.module.css';

export const meta = { id: 'FD-10', title: 'Slabs', path: 'fee-structure', section: 'Fees', states: ['default', 'loading', 'error'] };

export default function FD10FeeStructure() {
  const toast = useToast();
  const { feeSlabs } = useProtoStore();
  const q = useMockQuery(() => feeSlabs, [feeSlabs]);
  const rows = q.data || [];

  const exportHeaders = ['S.No', 'Therapy Hours / Day', 'Monthly Fee (INR)', 'Billing Cycle'];
  const exportRows = rows.map((x, idx) => [idx + 1, `${x.hours} hrs/day`, x.fee, 'Due on 1st of every month (pro-rata mid-month)']);
  const onCsv = () => { exportExcel('blessings-fee-slabs.csv', exportHeaders, exportRows); toast('Exported fee slabs to CSV'); };
  const onPdf = () => { if (!exportPdf('Fee Slabs', exportHeaders, exportRows)) toast('Allow popups to export PDF'); };

  const cols = [
    { key: 'sno', label: 'S.No', sort: false, render: (_x, idx) => <span className={p.muted}>{idx + 1}</span> },
    { key: 'hours', label: 'Therapy Hours / Day', sortValue: (x) => x.hours, render: (x) => <b>{x.hours} hrs / day</b> },
    { key: 'fee', label: 'Monthly Fee', sortValue: (x) => x.fee, render: (x) => <span className={p.money}>{formatINR(x.fee)} / month</span> },
    { key: 'cycle', label: 'Billing Cycle', sort: false, render: () => 'Due on 1st of every month (pro-rata mid-month)' },
  ];

  return (
    <>
      <PageHeader title="Slabs" desc="Monthly fee slabs by therapy hours per day. Reference for parent enquiries; managed by Super Admin." actions={<span className={d.ro}><IconEye size={14} />View only</span>} />
      <DataTable q={q} columns={cols} rows={rows} onExportCsv={onCsv} onExportPdf={onPdf} empty="No slabs configured" />
    </>
  );
}
