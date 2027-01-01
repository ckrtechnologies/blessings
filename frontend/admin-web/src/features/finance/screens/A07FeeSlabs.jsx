import { useEffect, useState } from 'react';
import { IconCheck, IconPlus, IconTrash } from '@tabler/icons-react';
import { Button, Input, StateView } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { formatDate, formatINR } from '@shared/utils/format';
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
    setRows(
      list.map((sl, i) => ({
        key: `${sl.id || sl.hours}-${i}`,
        hours: String(Number(sl.hours)),
        monthlyRs: String(Math.round(Number(sl.monthlyPaise || 0) / 100)),
        effectiveFrom: sl.effectiveFrom ? String(sl.effectiveFrom).slice(0, 10) : '',
      }))
    );
  }, [slabsQ.data]);

  const addSlab = () => {
    const used = new Set(rows.map((r) => Number(r.hours)));
    let nextH = 1;
    while (used.has(nextH) && nextH <= 8) nextH += 0.5;
    if (nextH > 8) nextH = 8;
    setRows((prev) => [
      ...prev,
      { key: `new-${Date.now()}`, hours: String(nextH), monthlyRs: '', effectiveFrom },
    ]);
  };

  const removeSlab = (idx) => {
    if (rows.length <= 1) {
      toast.error('At least one fee slab is required');
      return;
    }
    setRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const seen = new Set();
    for (const r of rows) {
      const h = Number(r.hours);
      if (seen.has(h)) {
        toast.error(`Duplicate slab for ${h} hrs/day`);
        return;
      }
      seen.add(h);
    }

    const payload = {
      effectiveFrom,
      slabs: rows
        .map((r) => ({
          hours: Number(r.hours),
          monthlyPaise: Math.round(Number(r.monthlyRs || 0) * 100),
        }))
        .sort((a, b) => a.hours - b.hours),
    };
    const v = validateWithZod(FeeSlabsSchema, payload);
    if (!v.ok) {
      toast.error(v.firstError || 'Check fee slab values');
      return;
    }
    try {
      await replaceSlabs(v.data).unwrap();
      toast(`Saved ${v.data.slabs.length} fee slabs effective ${formatDate(effectiveFrom)}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to save fee slabs'));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 820 }}>
      <StateView q={slabsQ} rows={6}>
        {() => (
          <form className={s.panel} onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h3 className={s.pTitle}>
              <span>Monthly Fee Slabs</span>
              <span className={s.muted} style={{ fontSize: 12 }}>Due on 1st of every month (joining date for 1st month)</span>
            </h3>

            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <div style={{ maxWidth: 240 }}>
                <Input
                  label="Effective From"
                  type="date"
                  value={effectiveFrom}
                  onChange={(e) => setEffectiveFrom(e.target.value)}
                  required
                />
              </div>
              <Button type="button" size="sm" block={false} variant="outline" onClick={addSlab}>
                <IconPlus size={15} />Add Slab
              </Button>
            </div>

            <div style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '60px 150px 220px 1fr 64px',
                  gap: 12,
                  alignItems: 'center',
                  padding: '9px 14px',
                  background: '#064e3b',
                  color: '#ffffff',
                  fontSize: 11,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                }}
              >
                <span>S.No</span>
                <span>Hours / Day</span>
                <span>Monthly Fee (₹)</span>
                <span>Preview &amp; Active Since</span>
                <span style={{ textAlign: 'right' }}>Action</span>
              </div>
              {rows.map((r, idx) => (
                <div
                  key={r.key}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '60px 150px 220px 1fr 64px',
                    gap: 12,
                    alignItems: 'center',
                    padding: '8px 14px',
                    borderTop: idx === 0 ? 'none' : '1px solid var(--color-border)',
                    background: idx % 2 === 1 ? 'var(--color-bg-sunken)' : 'var(--color-bg-surface)',
                  }}
                >
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-text-muted)' }}>{idx + 1}</span>
                  <Input
                    aria-label="Hours / Day"
                    type="number"
                    min="0.5"
                    max="8"
                    step="0.5"
                    value={r.hours}
                    onChange={(e) => {
                      const val = e.target.value;
                      setRows((prev) => prev.map((item, i) => (i === idx ? { ...item, hours: val } : item)));
                    }}
                    required
                  />
                  <Input
                    aria-label="Monthly Fee (₹)"
                    type="number"
                    min="1"
                    step="1"
                    value={r.monthlyRs}
                    onChange={(e) => {
                      const val = e.target.value;
                      setRows((prev) => prev.map((item, i) => (i === idx ? { ...item, monthlyRs: val } : item)));
                    }}
                    required
                  />
                  <div style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
                    <b style={{ color: 'var(--color-text-primary)' }}>{formatINR(Number(r.monthlyRs || 0))} / mo</b>
                    {r.effectiveFrom && <span style={{ marginLeft: 8, fontSize: 12, color: 'var(--color-text-muted)' }}>· Active since {formatDate(r.effectiveFrom)}</span>}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <Button
                      type="button"
                      size="xs"
                      block={false}
                      variant="danger"
                      onClick={() => removeSlab(idx)}
                      aria-label="Delete slab"
                    >
                      <IconTrash size={14} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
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
