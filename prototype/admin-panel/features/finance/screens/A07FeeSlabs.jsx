import { useState } from 'react';
import { IconEdit } from '@tabler/icons-react';
import { Button, Input, Modal } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import { formatINR } from '@shared/utils/format';
import { exportExcel, exportPdf } from '@shared/utils/exportData';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import p from '@shared/web/page.module.css';

export const meta = { id: 'A-07', title: 'Fee Slabs', path: 'fee-slabs', section: 'Fees', states: ['default', 'loading', 'error'] };

export default function A07FeeSlabs() {
  const toast = useToast();
  const { feeSlabs, students, updateFeeSlab } = useProtoStore();
  const [editSlab, setEditSlab] = useState(null);
  const [newFee, setNewFee] = useState('');

  const q = useMockQuery(() => feeSlabs, [feeSlabs]);
  const rows = q.data || [];

  const openEdit = (sl) => {
    setEditSlab(sl);
    setNewFee(String(sl.fee));
  };

  const saveEdit = () => {
    if (!editSlab || !(Number(newFee) > 0)) return;
    updateFeeSlab(editSlab.hours, Number(newFee));
    toast(`Updated ${editSlab.hours} hrs/day slab to ${formatINR(Number(newFee))}/month`);
    setEditSlab(null);
  };

  const exportHeaders = ['S.No', 'Therapy Hours / Day', 'Monthly Fee (INR)', 'Active Students', 'Billing Cycle'];
  const exportRows = rows.map((x, i) => [
    i + 1,
    `${x.hours} hrs/day`,
    x.fee,
    students.filter((st) => st.status === 'Active' && Number(st.hours) === Number(x.hours)).length,
    'Due on 1st of every month (pro-rata for mid-month joining)',
  ]);
  const onCsv = () => { exportExcel('blessings-admin-fee-slabs.csv', exportHeaders, exportRows); toast('Exported fee slabs to CSV'); };
  const onPdf = () => { if (!exportPdf('Fee Slabs', exportHeaders, exportRows)) toast('Allow popups to export PDF'); };

  const cols = [
    { key: 'sno', label: 'S.No', sort: false, render: (_x, i) => <span className={p.muted}>{i + 1}</span> },
    { key: 'hours', label: 'Therapy Hours / Day', sortValue: (x) => x.hours, render: (x) => <b>{x.hours} hrs / day</b> },
    { key: 'fee', label: 'Monthly Fee', sortValue: (x) => x.fee, render: (x) => <span className={p.money}>{formatINR(x.fee)} / month</span> },
    { key: 'count', label: 'Active Students', sort: false, render: (x) => `${students.filter((st) => st.status === 'Active' && Number(st.hours) === Number(x.hours)).length} students` },
    { key: 'cycle', label: 'Billing Cycle', sort: false, render: () => 'Due on 1st of every month (pro-rata mid-month)' },
    { key: 'act', label: 'Actions', num: true, sort: false, render: (x) => (
      <button type="button" className={p.tblBtn} onClick={() => openEdit(x)}><IconEdit size={14} />Edit</button>
    ) },
  ];

  return (
    <>
      <PageHeader title="Fee Slabs" desc="Monthly fee rate card by therapy hours per day. Managed exclusively by Super Admin." />
      <DataTable q={q} columns={cols} rows={rows} onExportCsv={onCsv} onExportPdf={onPdf} empty="No slabs configured" />

      <Modal
        open={!!editSlab}
        onClose={() => setEditSlab(null)}
        title={`Edit fee slab · ${editSlab?.hours} hrs/day`}
        width="sm"
        footer={<><Button size="sm" block={false} variant="outline" onClick={() => setEditSlab(null)}>Cancel</Button><Button size="sm" block={false} disabled={!(Number(newFee) > 0)} onClick={saveEdit}>Save slab</Button></>}
      >
        <Input label="Monthly fee (₹)" type="number" value={newFee} onChange={(e) => setNewFee(e.target.value)} />
      </Modal>
    </>
  );
}
