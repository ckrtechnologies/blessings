// A-07 Fee Slabs — matches prototype/admin-panel/features/finance/screens/A07FeeSlabs.jsx
import { useEffect, useState } from 'react';
import { IconDeviceFloppy } from '@tabler/icons-react';
import { Button, Input } from '../../../shared/ui/index.js';
import { formatINR } from '../../../shared/utils/format.js';
import { useGetFeeSlabsQuery, usePutFeeSlabsMutation } from '../api.js';

export default function A07FeeSlabs() {
  const { data, isLoading } = useGetFeeSlabsQuery();
  const [putSlabs, { isLoading: saving }] = usePutFeeSlabsMutation();
  const [effectiveFrom, setEffectiveFrom] = useState(new Date().toISOString().slice(0, 10));
  const [slabs, setSlabs] = useState([]);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (data?.data) {
      setSlabs(
        data.data.map((s) => ({
          hours: Number(s.hours),
          rupees: Math.round(Number(s.monthlyPaise) / 100),
        }))
      );
    }
  }, [data]);

  const handleSave = async (e) => {
    e.preventDefault();
    setMsg('');
    await putSlabs({
      effectiveFrom,
      slabs: slabs.map((s) => ({
        hours: Number(s.hours),
        monthlyPaise: Math.round(Number(s.rupees) * 100),
      })),
    }).unwrap();
    setMsg('Fee slabs updated.');
  };

  if (isLoading) return <div style={{ padding: 24 }}>Loading fee slabs…</div>;

  return (
    <form
      onSubmit={handleSave}
      style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        maxWidth: 680,
      }}
    >
      <h2 style={{ margin: 0, fontSize: 18 }}>Monthly Fee Slabs (Hours / Day)</h2>
      {msg && (
        <div style={{ background: 'var(--success-bg)', color: 'var(--success)', padding: 12, borderRadius: 8, fontWeight: 600 }}>
          {msg}
        </div>
      )}

      <div style={{ width: 220 }}>
        <Input
          label="Effective From"
          type="date"
          required
          value={effectiveFrom}
          onChange={(e) => setEffectiveFrom(e.target.value)}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
        {slabs.map((slab, idx) => (
          <Input
            key={slab.hours}
            label={`${slab.hours} hr/day (${formatINR(slab.rupees * 100)})`}
            type="number"
            min="100"
            value={slab.rupees}
            onChange={(e) =>
              setSlabs((prev) =>
                prev.map((x, i) => (i === idx ? { ...x, rupees: Number(e.target.value) } : x))
              )
            }
          />
        ))}
      </div>

      <div>
        <Button type="submit" loading={saving}>
          <IconDeviceFloppy size={16} /> Save Fee Slabs
        </Button>
      </div>
    </form>
  );
}
