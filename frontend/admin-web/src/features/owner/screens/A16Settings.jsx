import { useEffect, useState } from 'react';
import { IconCheck } from '@tabler/icons-react';
import { Button, Input, StateView } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import { SettingsSchema } from '@validation/schemas';
import { validateWithZod } from '@validation/validate';
import { useGetSettingsQuery, useUpdateSettingsMutation } from '../../../store/adminApi';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-16', title: 'Settings', path: 'settings', section: 'Setup', states: ['default', 'loading', 'error'] };

export default function A16Settings() {
  const toast = useToast();
  const setQ = useGetSettingsQuery();
  const [updateSettings, { isLoading: saving }] = useUpdateSettingsMutation();

  const [form, setForm] = useState({
    centre_name: '',
    centre_city: '',
    centre_phone: '',
    centre_address: '',
    upi_id: '',
    upi_name: '',
  });
  const [errs, setErrs] = useState({});

  useEffect(() => {
    const d = setQ.data?.settings || setQ.data;
    if (!d) return;
    setForm({
      centre_name: d.centre_name || d.centreName || '',
      centre_city: d.centre_city || d.centreCity || '',
      centre_phone: d.centre_phone || d.centrePhone || '',
      centre_address: d.centre_address || d.centreAddress || '',
      upi_id: d.upi_id || d.upiId || '',
      upi_name: d.upi_name || d.upiName || '',
    });
  }, [setQ.data]);

  const handleSave = async (e) => {
    e.preventDefault();
    const v = validateWithZod(SettingsSchema, form);
    if (!v.ok) {
      setErrs(v.errors);
      toast.error(v.firstError || 'Check settings fields');
      return;
    }
    setErrs({});
    try {
      await updateSettings(v.data).unwrap();
      toast('Saved centre settings');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to update settings'));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 760 }}>
      <StateView q={setQ} rows={6}>
        {() => (
          <form className={s.panel} onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h3 className={s.pTitle}>Centre Details &amp; UPI QR Settings</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Input label="Centre Name" placeholder="Not set up yet" value={form.centre_name} onChange={(e) => setForm({ ...form, centre_name: e.target.value })} error={errs.centre_name} required />
              <Input label="City" placeholder="Not set up yet" value={form.centre_city} onChange={(e) => setForm({ ...form, centre_city: e.target.value })} error={errs.centre_city} />
              <Input label="Phone" placeholder="Not set up yet" value={form.centre_phone} onChange={(e) => setForm({ ...form, centre_phone: e.target.value })} error={errs.centre_phone} />
              <Input label="Address" placeholder="Not set up yet" value={form.centre_address} onChange={(e) => setForm({ ...form, centre_address: e.target.value })} error={errs.centre_address} />
              <Input label="Centre UPI ID" placeholder="Not set up yet (e.g. blessings@icici)" value={form.upi_id} onChange={(e) => setForm({ ...form, upi_id: e.target.value })} error={errs.upi_id} />
              <Input label="UPI Payee Name" placeholder="Not set up yet" value={form.upi_name} onChange={(e) => setForm({ ...form, upi_name: e.target.value })} error={errs.upi_name} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button type="submit" size="sm" block={false} loading={saving} disabled={saving}>
                <IconCheck size={15} />Save Settings
              </Button>
            </div>
          </form>
        )}
      </StateView>
    </div>
  );
}
