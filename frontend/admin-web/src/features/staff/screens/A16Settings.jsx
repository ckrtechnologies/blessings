// A-16 Settings — matches prototype/admin-panel/features/owner/screens/A16Settings.jsx
import { useEffect, useState } from 'react';
import { IconDeviceFloppy } from '@tabler/icons-react';
import { Button, Input } from '../../../shared/ui/index.js';
import { useGetSettingsQuery, usePatchSettingsMutation } from '../api.js';

export default function A16Settings() {
  const { data, isLoading } = useGetSettingsQuery();
  const [patchSettings, { isLoading: saving }] = usePatchSettingsMutation();

  const [centreName, setCentreName] = useState('');
  const [centreCity, setCentreCity] = useState('');
  const [upiId, setUpiId] = useState('');
  const [upiName, setUpiName] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    const s = data?.data?.settings;
    if (s) {
      setCentreName(s.centre_name || '');
      setCentreCity(s.centre_city || '');
      setUpiId(s.upi_id || '');
      setUpiName(s.upi_name || '');
    }
  }, [data]);

  const handleSave = async (e) => {
    e.preventDefault();
    setMsg('');
    await patchSettings({
      centre_name: centreName,
      centre_city: centreCity,
      upi_id: upiId,
      upi_name: upiName,
    }).unwrap();
    setMsg('Centre settings saved.');
  };

  if (isLoading) return <div style={{ padding: 24 }}>Loading settings…</div>;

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
        gap: 14,
        maxWidth: 640,
      }}
    >
      <h2 style={{ margin: 0, fontSize: 18 }}>Centre & UPI Settings</h2>
      {msg && (
        <div style={{ background: 'var(--success-bg)', color: 'var(--success)', padding: 12, borderRadius: 8, fontWeight: 600 }}>
          {msg}
        </div>
      )}

      <Input label="Centre Name" value={centreName} onChange={(e) => setCentreName(e.target.value)} />
      <Input label="City" value={centreCity} onChange={(e) => setCentreCity(e.target.value)} />
      <Input label="UPI ID (for Parent QR)" value={upiId} onChange={(e) => setUpiId(e.target.value)} />
      <Input label="UPI Display Name" value={upiName} onChange={(e) => setUpiName(e.target.value)} />

      <div>
        <Button type="submit" loading={saving}>
          <IconDeviceFloppy size={16} /> Save Settings
        </Button>
      </div>
    </form>
  );
}
