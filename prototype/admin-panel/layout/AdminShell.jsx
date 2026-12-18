import { useMemo } from 'react';
import PanelLayout from '@shared/layout/PanelLayout';
import { useProtoStore } from '@shared/mocks/ProtoStoreContext';
import useGo from '../hooks/useGo';
import { buildNavGroups, owner } from '../data/nav';

export default function AdminShell({ meta, children }) {
  const go = useGo();
  const { students, enquiries, therapists, appointments, fees, qrProofs, receipts, leaveRequests } = useProtoStore();

  const counts = useMemo(() => ({
    enquiries: enquiries.filter((e) => (e.stage || 'Working') === 'Working').length,
    dues: fees.filter((f) => Math.max(0, f.amount - (f.discount || 0) - (f.paid || 0)) > 0).length,
    qr: qrProofs.filter((q) => q.status === 'Pending').length,
    appointments: appointments.filter((a) => a.status === 'Booked').length,
    leaves: leaveRequests.filter((l) => l.status === 'Pending').length,
  }), [enquiries, fees, qrProofs, appointments, leaveRequests]);

  const groups = useMemo(() => buildNavGroups(counts), [counts]);

  const alerts = useMemo(() => {
    const out = [];
    if (counts.qr) out.push([`${counts.qr} QR payment${counts.qr > 1 ? 's' : ''} to verify`, 'Tap to open QR verify', 'Pending']);
    if (counts.leaves) out.push([`${counts.leaves} leave request${counts.leaves > 1 ? 's' : ''} pending`, 'Staff leave approval needed', 'Pending']);
    if (counts.dues) out.push([`${counts.dues} fee invoice${counts.dues > 1 ? 's' : ''} due`, 'Pending parent settlement', 'Fees']);
    return out;
  }, [counts]);

  const onSearch = (raw) => {
    const q = raw.toLowerCase();
    const out = [];
    for (const s of students) {
      if ((s.name + s.adm + s.parent + s.phone).toLowerCase().includes(q)) {
        out.push({ key: `st-${s.id}`, type: 'Student', label: `${s.name} (${s.adm})`, sub: `${s.parent} · ${s.phone}`, path: `student/${s.id}` });
      }
    }
    for (const e of enquiries) {
      if ((e.id + e.child + e.parent + e.phone).toLowerCase().includes(q)) {
        out.push({ key: `en-${e.id}`, type: 'Enquiry', label: `${e.child} (${e.id})`, sub: `${e.parent} · ${e.stage || 'Working'}`, path: 'enquiries' });
      }
    }
    for (const t of therapists) {
      if ((t.name + (t.speciality || '') + (t.empCode || '')).toLowerCase().includes(q)) {
        out.push({ key: `th-${t.id}`, type: 'Teacher', label: t.name, sub: `${t.speciality} · ${t.room || 'Room 1'}`, path: 'staff' });
      }
    }
    for (const r of receipts) {
      if ((r.no + (r.ref || '')).toLowerCase().includes(q)) {
        out.push({ key: `rc-${r.id}`, type: 'Receipt', label: r.no, sub: `₹${r.amount} · ${r.mode}`, path: 'receipts' });
      }
    }
    for (const a of appointments) {
      if ((a.id + a.e.child + a.e.parent).toLowerCase().includes(q)) {
        out.push({ key: `ap-${a.id}`, type: a.kind || 'OPD', label: `${a.e.child} · ${a.date}`, sub: `${a.time} · ${a.status}`, path: 'appointments' });
      }
    }
    return out.slice(0, 12);
  };

  return (
    <PanelLayout
      domainId="admin-panel"
      label="Super Admin"
      title={meta.title}
      groups={groups}
      active={meta.navId || meta.id}
      user={owner}
      alerts={alerts}
      searchHint="Search student, enquiry, teacher, receipt…"
      onSearch={onSearch}
      onGo={go}
      onLogout={() => go('login')}
      bare={meta.bare}
      footer="Blessings · Super Admin"
    >
      {children}
    </PanelLayout>
  );
}
