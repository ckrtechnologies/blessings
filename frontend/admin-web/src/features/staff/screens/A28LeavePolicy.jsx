import { useEffect, useState } from 'react';
import { IconCheck, IconPlus, IconTrash } from '@tabler/icons-react';
import { Button, Input, StateView } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import { LeavePolicySchema } from '@validation/schemas';
import { validateWithZod } from '@validation/validate';
import { useGetLeavePolicyQuery, useUpdateLeavePolicyMutation } from '../../../store/adminApi';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-28', title: 'Leave Policy', path: 'leave-policy', section: 'Staff', states: ['default', 'loading', 'error'] };

export default function A28LeavePolicy() {
  const toast = useToast();
  const polQ = useGetLeavePolicyQuery();
  const [updatePol, { isLoading: saving }] = useUpdateLeavePolicyMutation();

  const [lateAfter, setLateAfter] = useState('09:15');
  const [types, setTypes] = useState([]);

  useEffect(() => {
    const d = polQ.data;
    if (!d) return;
    if (d.lateAfter) setLateAfter(String(d.lateAfter).slice(0, 5));
    const list = Array.isArray(d.types) ? d.types : [];
    if (list.length) {
      setTypes(
        list.map((t) => ({
          id: t.id,
          name: t.name || '',
          daysPerYear: Number(t.daysPerYear ?? 0),
          noticeDays: Number(t.noticeDays ?? 0),
          carryForwardDays: Number(t.carryForwardDays ?? 0),
          halfDayAllowed: !!t.halfDayAllowed,
          ruleNote: t.ruleNote || '',
          active: t.active !== false,
        }))
      );
    }
  }, [polQ.data]);

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      lateAfter,
      types: types.map((t) => ({
        id: t.id || t.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 24) || `leave_${Date.now()}`,
        name: t.name.trim(),
        daysPerYear: Number(t.daysPerYear || 0),
        noticeDays: Number(t.noticeDays || 0),
        carryForwardDays: Number(t.carryForwardDays || 0),
        halfDayAllowed: !!t.halfDayAllowed,
        ruleNote: t.ruleNote?.trim() || null,
        active: t.active !== false,
      })),
    };
    const v = validateWithZod(LeavePolicySchema, payload);
    if (!v.ok) {
      toast.error(v.firstError || 'Check leave policy fields');
      return;
    }
    try {
      await updatePol(v.data).unwrap();
      toast('Saved leave policy');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to save leave policy'));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto', flex: '1 1 0%', minHeight: 0 }}>
      <StateView q={polQ} rows={5}>
        {() => (
          <form className={s.panel} onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h3 className={s.pTitle}>
              <span>Centre Leave Policy</span>
              <Button type="button" size="xs" block={false} variant="outline" onClick={() => setTypes((p) => [...p, { id: `custom_${p.length + 1}`, name: '', daysPerYear: 6, noticeDays: 1, carryForwardDays: 0, halfDayAllowed: true, ruleNote: '', active: true }])}>
                <IconPlus size={13} />Add category
              </Button>
            </h3>

            <div style={{ maxWidth: 220 }}>
              <Input label="Mark Staff Late After" type="time" value={lateAfter} onChange={(e) => setLateAfter(e.target.value)} required />
            </div>

            {types.map((t, idx) => (
              <div key={t.id || idx} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr auto', gap: 10, alignItems: 'end', padding: 10, borderRadius: 10, background: 'var(--color-bg-sunken)' }}>
                <Input label="Category Name" value={t.name} onChange={(e) => setTypes((p) => p.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))} required />
                <Input label="Days / Year" type="number" min="0" value={t.daysPerYear} onChange={(e) => setTypes((p) => p.map((x, i) => (i === idx ? { ...x, daysPerYear: e.target.value } : x)))} required />
                <Input label="Notice Days" type="number" min="0" value={t.noticeDays} onChange={(e) => setTypes((p) => p.map((x, i) => (i === idx ? { ...x, noticeDays: e.target.value } : x)))} />
                <Input label="Carry Forward" type="number" min="0" value={t.carryForwardDays} onChange={(e) => setTypes((p) => p.map((x, i) => (i === idx ? { ...x, carryForwardDays: e.target.value } : x)))} />
                {types.length > 1 && (
                  <Button type="button" size="xs" block={false} variant="danger" onClick={() => setTypes((p) => p.filter((_, i) => i !== idx))}>
                    <IconTrash size={13} />
                  </Button>
                )}
              </div>
            ))}

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button type="submit" size="sm" block={false} loading={saving} disabled={saving}>
                <IconCheck size={15} />Save Policy
              </Button>
            </div>
          </form>
        )}
      </StateView>
    </div>
  );
}
