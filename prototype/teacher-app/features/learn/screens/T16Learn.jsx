import { useState } from 'react';
import { IconSearch, IconUserHeart } from '@tabler/icons-react';
import { Badge, BottomSheet, Button, Chip, Input, StateView, VideoThumb } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import useTherapist from '../../../hooks/useTherapist';
import { videos, videoTopics } from '../../../data/content';
import s from '../learn.module.css';
import c from '../../../components/screen.module.css';

export const meta = { id: 'T-16', title: 'Learn (Videos & Recommend)', path: 'learn', section: 'Learn', header: 'root', tabBar: true, tab: 'learn', states: ['default', 'loading', 'error'] };

export default function T16Learn() {
  const toast = useToast();
  const { students } = useTherapist();
  const [topic, setTopic] = useState('All');
  const [term, setTerm] = useState('');
  const [rec, setRec] = useState(null);
  const q = useMockQuery(() => videos);
  return (
    <MobileScreen>
      <div className={s.search}><Input icon={IconSearch} placeholder="Search videos" value={term} onChange={(e) => setTerm(e.target.value)} /></div>
      <div className={[c.chips, s.chipsTop].join(' ')}>{['All', ...videoTopics].map((t) => <Chip key={t} active={topic === t} onClick={() => setTopic(t)}>{t}</Chip>)}</div>
      <StateView q={q} rows={6}>{(list) => (
        <>
          {list.filter((v) => (topic === 'All' || v.topic === topic) && v.title.toLowerCase().includes(term.toLowerCase())).map((v) => (
            <div key={v.id} className={s.row}>
              <span className={s.thumb} onClick={() => toast('Playing in YouTube player')}><VideoThumb video={v} size="sm" /></span>
              <div className={s.body}>
                <b>{v.title}</b>
                <span><Badge tone="brand">{v.topic}</Badge> {v.mins} min</span>
                <button className={s.rec} onClick={() => setRec(v)}><IconUserHeart size={16} />Recommend to parent</button>
              </div>
            </div>
          ))}
          <p className={s.note}>Videos sync from @BLESSINGSMANINDER. Titles shown are samples.</p>
        </>
      )}</StateView>
      <BottomSheet open={!!rec} onClose={() => setRec(null)} title="Recommend to a parent">
        <div className={c.stack}>
          <Input label="Child" as="select">{students.filter((x) => x.status === 'Active').length ? students.filter((x) => x.status === 'Active').map((x) => <option key={x.id}>{x.name} · {x.parent}</option>) : <option value="">No active students assigned</option>}</Input>
          <Input as="textarea" label="Note for the parent" placeholder="e.g. Try this for 10 minutes daily" />
          <Button disabled={!students.some((x) => x.status === 'Active')} onClick={() => { setRec(null); toast("Recommended · shows in the parent's Learn tab"); }}>Recommend</Button>
        </div>
      </BottomSheet>
    </MobileScreen>
  );
}
