import { IconAlertTriangle, IconFileTypePdf, IconShieldCheck, IconLock } from '@tabler/icons-react';
import { INTAKE_CONDITIONS } from '@shared/mocks/seed';
import { formatDate } from '@shared/utils/format';
import s from '../page.module.css';
import k from './IntakeSummary.module.css';

// Read-only view of the "General Questionnaire for Parents". Health details: owner + assigned therapists only.
export default function IntakeSummary({ child, intake }) {
  const i = intake;
  return (
    <>
      {i.alerts.length > 0 && <div className={k.alert}><IconAlertTriangle size={18} /><b>Health alert:</b> {i.alerts.join(', ')}{i.allergy ? ` (allergy: ${i.allergy})` : ''} · Medicines: {i.medicines}</div>}
      <div className={s.half}>
        <div className={s.panel}>
          <h3 className={s.pTitle}>Child information<small className={k.priv}><IconLock size={12} />owner & therapists only</small></h3>
          <div className={s.kv}>Name<b>{child.name}</b></div>
          <div className={s.kv}>Age · gender<b>{child.age} yrs · {child.gender || '—'}</b></div>
          <div className={s.kv}>Weight · height<b>{i.weight} · {i.height}</b></div>
          <div className={s.kv}>Diagnosis<b>{i.diagnosis}</b></div>
          <div className={s.kv}>Place<b>{i.place}</b></div>
          <div className={s.kv}>Aadhaar<b>{i.childAadhaar} (last 4 kept)</b></div>
          <div className={s.kv}>On-going medicines<b>{i.medicines}</b></div>
          <div className={s.kv}>Diagnosis report<b>{i.report ? <span className={k.file}><IconFileTypePdf size={16} />{i.report}</span> : 'Not attached'}</b></div>
        </div>
        <div className={s.panel}>
          <h3 className={s.pTitle}>Issues (yes / no)<small>{i.yes.length} of {INTAKE_CONDITIONS.length} yes</small></h3>
          <div className={k.grid}>{INTAKE_CONDITIONS.map((c) => <span key={c} className={i.yes.includes(c) ? k.yes : k.no}>{c}<b>{i.yes.includes(c) ? 'Yes' : 'No'}</b></span>)}</div>
        </div>
      </div>
      <div className={s.half}>
        {[['Father', i.father], ['Mother', i.mother]].map(([t, p]) => (
          <div key={t} className={s.panel}>
            <h3 className={s.pTitle}>{t}</h3>
            <div className={s.kv}>Name · age<b>{p.name} · {p.age}</b></div>
            <div className={s.kv}>Occupation<b>{p.occupation}</b></div>
            <div className={s.kv}>Contact<b>{p.phone}</b></div>
            <div className={s.kv}>Aadhaar<b>{p.aadhaar}</b></div>
          </div>
        ))}
      </div>
      <div className={k.consent}><IconShieldCheck size={18} />Declaration and consent by <b>{i.declaration.by}</b> on {formatDate(i.declaration.date)}, {i.declaration.time} · {i.declaration.via}</div>
    </>
  );
}
