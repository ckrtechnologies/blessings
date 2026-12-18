import { useState } from 'react';
import { IconCheck, IconRefresh } from '@tabler/icons-react';
import { Button, Input } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import PageHeader from '@shared/web/PageHeader';
import { Section, Full } from '@shared/web/FormGrid';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-16', title: 'Settings', path: 'settings', section: 'Setup', states: ['default'] };

export default function A16Settings() {
  const toast = useToast();
  const { centreSettings, updateCentreSettings, resetStore } = useProtoStore();
  const [form, setForm] = useState(() => ({ ...centreSettings }));

  const save = () => {
    updateCentreSettings({ ...form, dueDay: Number(form.dueDay) || 10 });
    toast('Centre settings saved');
  };

  return (
    <>
      <PageHeader
        title="Settings"
        desc="Centre profile, receipt prefix, UPI QR ID, and billing due day."
        actions={<span className={s.btnRow}><Button size="sm" block={false} variant="outline" onClick={() => { resetStore(); toast('All prototype data cleared'); }}><IconRefresh size={16} />Reset prototype data</Button><Button size="sm" block={false} onClick={save}><IconCheck size={16} />Save settings</Button></span>}
      />
      <div className={s.form}>
        <Section title="Centre & billing configuration">
          <Full><Input label="Centre name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /></Full>
          <Input label="Owner / Director" value={form.owner} onChange={(e) => setForm((f) => ({ ...f, owner: e.target.value }))} />
          <Input label="Centre phone" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
          <Input label="UPI ID (for Parent QR)" value={form.upiId} onChange={(e) => setForm((f) => ({ ...f, upiId: e.target.value }))} />
          <Input label="Receipt prefix" value={form.receiptPrefix} onChange={(e) => setForm((f) => ({ ...f, receiptPrefix: e.target.value }))} />
          <Input label="Monthly due day" type="number" value={String(form.dueDay)} onChange={(e) => setForm((f) => ({ ...f, dueDay: e.target.value }))} />
        </Section>
      </div>
    </>
  );
}
