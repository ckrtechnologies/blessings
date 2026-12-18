import { useNavigate } from 'react-router-dom';
import { IconArrowLeft, IconPrinter } from '@tabler/icons-react';
import Logo from '@shared/ui/Logo';
import { usePrototype } from '../context/PrototypeContext';
import domains from '../../domains.config';
import s from './SignOff.module.css';

export default function SignOff() {
  const { config } = usePrototype();
  const nav = useNavigate();
  return (
    <div className={s.page}>
      <div className={s.tools}>
        <button onClick={() => nav('/')}><IconArrowLeft size={18} />Back to modules</button>
        <button onClick={() => window.print()}><IconPrinter size={18} />Print</button>
      </div>
      <article className={s.sheet}>
        <Logo size={52} tagline />
        <h1>Prototype Acceptance & Sign-off</h1>
        <dl className={s.meta}>
          <dt>Project</dt><dd>{config.clientLegal}</dd>
          <dt>Prototype</dt><dd>{config.version} · {config.date}</dd>
          <dt>Intake</dt><dd>{config.intakeVersion} · {config.tokensVersion}</dd>
          <dt>Scope reference</dt><dd>{config.storiesVersion} — Phase 1 enabled, Phase 2 & 3 shown locked</dd>
        </dl>
        <table className={s.tbl}>
          <thead><tr><th>Module</th><th>Type</th><th>Screens</th><th>Screen IDs</th></tr></thead>
          <tbody>
            {domains.map(({ manifest: m }) => { const sc = m.sections.flatMap((x) => x.screens).sort((a, b) => parseInt(a.id.split('-')[1], 10) - parseInt(b.id.split('-')[1], 10)); return (
              <tr key={m.id}><td>{m.name}</td><td>{m.type === 'mobile' ? 'Mobile app' : 'Web panel'}</td><td>{sc.length}</td><td>{sc[0].id} – {sc[sc.length - 1].id}</td></tr>
            ); })}
          </tbody>
        </table>
        <table className={[s.tbl, s.sign].join(' ')}>
          <thead><tr><th></th><th>Client approver</th><th>CKR Delivery Lead</th></tr></thead>
          <tbody>
            <tr><td>Name</td><td>Ms Maninder Kaur</td><td>Chandan Mallik</td></tr>
            <tr><td>Role</td><td>Authorised Signatory</td><td>Co-Founder & CTO, CKR Technologies</td></tr>
            <tr><td>Date</td><td></td><td></td></tr>
            <tr className={s.sigrow}><td>Signature</td><td></td><td></td></tr>
          </tbody>
        </table>
        <p className={s.note}>This signed version is the reference for UAT. Changes after sign-off are change requests.</p>
      </article>
    </div>
  );
}
