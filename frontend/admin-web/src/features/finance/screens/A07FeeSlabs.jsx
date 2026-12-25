import { useEffect, useState } from 'react';
import { IconCheck } from '@tabler/icons-react';
import { Button, Input, StateView } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatINR } from '@shared/utils/format';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import { FeeSlabsSchema } from '@validation/schemas';
import { validateWithZod } from '@validation/validate';
import { useGetFeeSlabsQuery, useReplaceFeeSlabsMutation } from '../../../store/adminApi';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-07', title: 'Fee Slabs', path: 'slabs', section: 'Fees', states: ['default', 'loading', 'error'] };

export default function A07FeeSlabs() {
  const toast = useToast();
  const slabsQ = useGetFeeSlabsQuery();
  const [replaceSlabs, { isLoading }] = useReplaceFeeSlabsMutation();
  const todayIst = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

  const [effectiveFrom, setEffectiveFrom] = useState(todayIst);
  const [rows, setRows] = useState([]);

  useEffect(() => {
    const list = Array.isArray(slabsQ.data) ? slabsQ.data : slabsQ.data?.items || [];
    if (list.length > 0) {
      setRows(
        list.map((sl) => ({
          hours: Number(sl.hours),
          monthlyRs: Math.round(Number(sl.monthlyPaise || 0) / 100),
        }))
      );
    }
  }, [slabsQ.data]);

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      effectiveFrom,
      slabs: rows.map((r) => ({
        hours: Number(r.hours),
        monthlyPaise: Math.round(Number(r.monthlyRs || 0) * 100),
      })),
    };
    const v = validateWithZod(FeeSlabsSchema, payload);
    if (!v.ok) {
      toast.error(v.firstError || 'Check fee slab values');
      return;
    }
    try {
      await replaceSlabs(v.data).unwrap();
      toast(`Updated fee slabs effective ${effectiveFrom}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to save fee slabs'));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 680 }}>
      <StateView q={slabsQ} rows={6}>
        {() => (
          <form className={s.panel} onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h3 className={s.pTitle}>
              <span>Monthly Fee Slabs</span>
              <span className={s.muted} style={{ fontSize: 12 }}>Due on 5th of every month (joining date for 1st month)</span>
            </h3>

            <div style={{ maxWidth: 240 }}>
              <Input
                label="Effective From"
                type="date"
                value={effectiveFrom}
                onChange={(e) => setEffectiveFrom(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 12 }}>
              {rows.map((r, idx) => (
                <Input
                  key={r.hours}
                  label={`${r.hours} hr${r.hours === 1 ? '' : 's'}/day (₹/mo)`}
                  type="number"
                  min="1"
                  step="1"
                  value={r.monthlyRs}
                  onChange={(e) => {
                    const val = e.target.value;
                    setRows((prev) => prev.map((item, i) => (i === idx ? { ...item, monthlyRs: val } : item)));
                  }}
                  hint={formatINR(Number(r.monthlyRs || 0))}
                  required
                />
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button type="submit" size="sm" block={false} loading={isLoading} disabled={isLoading}>
                <IconCheck size={15} />{isLoading ? 'Saving…' : 'Save Fee Slabs'}
              </Button>
            </div>
          </form>
        )}
      </StateView>
    </div>
  );
}
