import { useState } from 'react';
import { IconFileUpload, IconFileCheck, IconCircleCheck } from '@tabler/icons-react';
import { Button, Chip, Input, SectionTitle, Logo } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import { centre, INTAKE_CONDITIONS } from '../../../data/content';
import s from '../intake.module.css';

export const meta = { id: 'P-26', title: 'Questionnaire Link (New Parent, No Login)', path: 'questionnaire', section: 'Onboarding', header: 'flow', appTitle: 'General Questionnaire', step: 'Before your meeting', back: 'splash', tabBar: false, states: ['default'] };

export default function P26IntakeLink() {
  const [yes, setYes] = useState(['Speech Delay']);
  const [file, setFile] = useState(false);
  const [agree, setAgree] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState('');
  const flip = (c) => setYes(yes.includes(c) ? yes.filter((x) => x !== c) : [...yes, c]);
  if (done) return (
    <MobileScreen>
      <div className={s.done}><IconCircleCheck size={64} stroke={1.75} /><h1>Thank you, Shalini</h1><p>Your questionnaire has reached {centre.short}. Ms Maninder Kaur will read it before your meeting on Wed 02 Dec, 12:30 pm.</p><p className={s.small}>{centre.address} · {centre.phoneDisplay}</p></div>
    </MobileScreen>
  );
  return (
    <MobileScreen sunken cta={<Button onClick={() => (agree ? setDone(true) : setErr('Please tick the declaration'))}>Submit questionnaire</Button>}>
      <div className={s.brand}><Logo size={36} /><span>{centre.address}<br />{centre.phoneDisplay}</span></div>
      <SectionTitle>Child information</SectionTitle>
      <div className={s.form}>
        <Input label="Child's name *" defaultValue="Advik Rana" />
        <div className={s.row}><Input label="Age *" type="number" defaultValue="4" /><Input label="Gender" as="select"><option>Boy</option><option>Girl</option></Input></div>
        <div className={s.row}><Input label="Weight" defaultValue="16 kg" /><Input label="Height" defaultValue="102 cm" /></div>
        <Input label="Diagnosis (if any)" placeholder="e.g. speech and language delay" />
        <Input label="Aadhaar (last 4 digits only)" inputMode="numeric" maxLength={4} placeholder="e.g. 4821" />
      </div>
      <SectionTitle>Does your child have these issues?</SectionTitle>
      <div className={s.chips}>{INTAKE_CONDITIONS.map((c) => <Chip key={c} active={yes.includes(c)} onClick={() => flip(c)}>{c}</Chip>)}</div>
      <SectionTitle>On-going treatment</SectionTitle>
      <div className={s.form}><Input label="Medicines your child is taking" placeholder="Name, dose and timing · or None" /></div>
      <SectionTitle>Parents' information</SectionTitle>
      <div className={s.form}>
        <Input label="Father's name" defaultValue="Rahul Rana" />
        <div className={s.row}><Input label="Age" defaultValue="34" /><Input label="Occupation" defaultValue="Business" /></div>
        <Input label="Father's mobile" prefix="+91" defaultValue="98134 51207" />
        <Input label="Mother's name" defaultValue="Shalini Rana" />
        <div className={s.row}><Input label="Age" defaultValue="31" /><Input label="Occupation" defaultValue="Homemaker" /></div>
        <Input label="Mother's mobile" prefix="+91" defaultValue="98134 22091" />
      </div>
      <SectionTitle>Diagnosis report & declaration</SectionTitle>
      <div className={s.form}>
        <button type="button" className={[s.upload, file ? s.uploadOn : ''].join(' ')} onClick={() => setFile(true)}>{file ? <IconFileCheck size={26} /> : <IconFileUpload size={26} />}<span>{file ? 'Report_Advik.pdf · 1.2 MB' : 'Attach diagnosis report, if available'}</span></button>
        <label className={s.check}><input type="checkbox" checked={agree} onChange={(e) => { setAgree(e.target.checked); setErr(''); }} /><span>I, Shalini Rana, hereby declare that the above information given by me is correct, and I agree to {centre.short} storing it to plan my child's therapy.</span></label>
        {err && <span className={s.err}>{err}</span>}
      </div>
      <div className={s.pad} />
    </MobileScreen>
  );
}
