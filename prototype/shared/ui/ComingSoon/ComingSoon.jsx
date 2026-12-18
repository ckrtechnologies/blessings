import { IconLock, IconCalendarTime } from '@tabler/icons-react';
import BottomSheet from '../BottomSheet';
import Modal from '../Modal';
import Button from '../Button';
import s from './ComingSoon.module.css';
// "Coming soon" for locked Phase 2 / Phase 3 features. Mobile → bottom sheet, web → modal.
export default function ComingSoon({ item, onClose, web }) {
  if (!item) return null;
  const body = (
    <div className={s.body}>
      <span className={s.ic}><IconLock size={40} stroke={1.5} /></span>
      <span className={s.phase}><IconCalendarTime size={16} stroke={2} />Phase {item.phase} · Coming soon</span>
      <h3 className={s.t}>{item.title}</h3>
      <p className={s.p}>{item.note || `This feature is planned for Phase ${item.phase}. It is shown here so you can see the full roadmap; it is not part of the Phase 1 launch.`}</p>
      {!web && <Button onClick={onClose}>Got it</Button>}
    </div>
  );
  return web
    ? <Modal open title="Coming soon" onClose={onClose} width="sm" footer={<Button block={false} size="sm" onClick={onClose}>Got it</Button>}>{body}</Modal>
    : <BottomSheet open onClose={onClose}>{body}</BottomSheet>;
}
