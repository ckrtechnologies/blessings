import { useState } from 'react';
import { IconCircleCheck, IconDeviceMobile, IconNotes, IconUser } from '@tabler/icons-react';
import { Badge, Button, Chip, Input, SectionTitle } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useToast from '@shared/hooks/useToast';
import useGo from '../../../hooks/useGo';
import useChild from '../../../hooks/useChild';
import c from '../../../components/Card/screen.module.css';

export const meta = { id: 'P-29', title: 'Admission Enquiry', path: 'enquiry', section: 'Account', header: 'root', tabBar: true, tab: 'enquiry', states: ['default'] };

const CONCERNS = ['Speech delay', 'Occupational therapy', 'Behaviour therapy', 'Special education', 'Sensory integration', 'Developmental delay'];

export default function P29GuestEnquiry() {
  const go = useGo();
  const toast = useToast();
  const { guestUser, child, addEnquiry } = useChild();

  const [parentName, setParentName] = useState(() => guestUser?.name || (child?.isPlaceholder ? '' : child?.parent) || '');
  const [phone, setPhone] = useState(() => (guestUser?.phone || (child?.isPlaceholder ? '' : child?.phone) || '').replace(/^\+91\s*/, '').replace(/\s+/g, ''));
  const [childName, setChildName] = useState('');
  const [age, setAge] = useState('4');
  const [concern, setConcern] = useState('Speech delay');
  const [notes, setNotes] = useState('');
  const [errs, setErrs] = useState({});
  const [submittedId, setSubmittedId] = useState('');

  const submit = () => {
    const e = {};
    const digits = phone.replace(/\D/g, '').slice(-10);
    if (!parentName.trim()) e.parentName = 'Enter parent name';
    if (!/^\d{10}$/.test(digits)) e.phone = 'Enter 10-digit mobile number';
    if (!childName.trim()) e.childName = "Enter child's name";
    if (!age || Number(age) <= 0) e.age = 'Enter valid age';
    setErrs(e);
    if (Object.keys(e).length) return;

    const id = addEnquiry({
      child: childName.trim(),
      age: Number(age) || 4,
      parent: parentName.trim(),
      phone: `+91 ${digits}`,
      concern,
      source: 'Parent App (Guest)',
      notes: notes.trim(),
    });
    setSubmittedId(id);
    toast(`Enquiry ${id} submitted to Blessings Front Desk`);
  };

  if (submittedId) {
    return (
      <MobileScreen sunken>
        <div className={c.center}>
          <span className={[c.bigIc, c.ok].join(' ')}><IconCircleCheck size={52} stroke={1.75} /></span>
          <Badge tone="success">{submittedId}</Badge>
          <h1 className={c.h1}>Enquiry submitted!</h1>
          <p className={c.p}>
            Thank you, {parentName}. Our front desk team has received your enquiry for <b>{childName}</b> and will call you on <b>+91 {phone.replace(/\D/g, '').slice(-10)}</b> to schedule an OPD visit with Ms Maninder Kaur.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%', marginTop: 16 }}>
            <Button onClick={() => go('learn')}>Explore Educational Videos</Button>
            <Button variant="outline" onClick={() => { setSubmittedId(''); setChildName(''); setNotes(''); }}>Submit another enquiry</Button>
          </div>
        </div>
      </MobileScreen>
    );
  }

  return (
    <MobileScreen cta={<Button onClick={submit}>Submit Enquiry</Button>}>
      <div className={c.hero}>
        <span className={c.heroLabel}>Blessings · Model Town, Karnal</span>
        <span className={c.heroValue} style={{ fontSize: 22 }}>Admission Enquiry</span>
        <span className={c.heroSub}>Share basic details and our front desk will reach out for an OPD assessment.</span>
      </div>

      <div className={[c.pad, c.stack].join(' ')}>
        <Input
          label="Parent / Guardian name *"
          icon={IconUser}
          value={parentName}
          onChange={(e) => { setParentName(e.target.value); setErrs((p) => ({ ...p, parentName: '' })); }}
          error={errs.parentName}
          placeholder="e.g. Ananya Sharma"
        />
        <Input
          label="Mobile number *"
          icon={IconDeviceMobile}
          prefix="+91"
          type="tel"
          inputMode="numeric"
          maxLength={10}
          value={phone}
          onChange={(e) => { setPhone(e.target.value.replace(/\D/g, '').slice(0, 10)); setErrs((p) => ({ ...p, phone: '' })); }}
          error={errs.phone}
        />
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 10 }}>
          <Input
            label="Child's name *"
            value={childName}
            onChange={(e) => { setChildName(e.target.value); setErrs((p) => ({ ...p, childName: '' })); }}
            error={errs.childName}
            placeholder="e.g. Aarav"
          />
          <Input
            label="Age (yrs) *"
            type="number"
            value={age}
            onChange={(e) => { setAge(e.target.value); setErrs((p) => ({ ...p, age: '' })); }}
            error={errs.age}
          />
        </div>
      </div>

      <SectionTitle>Primary concern / therapy</SectionTitle>
      <div className={c.chips}>
        {CONCERNS.map((x) => (
          <Chip key={x} active={concern === x} onClick={() => setConcern(x)}>{x}</Chip>
        ))}
      </div>

      <div className={c.pad}>
        <Input
          as="textarea"
          icon={IconNotes}
          label="Notes / preferred time to call (optional)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g. Looking for morning speech therapy slots"
        />
      </div>
    </MobileScreen>
  );
}
