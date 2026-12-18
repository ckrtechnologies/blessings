import { useState } from 'react';
import { IconSearch } from '@tabler/icons-react';
import { Badge, Chip, Input, SectionTitle, StateView, VideoThumb } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useMockQuery from '@shared/hooks/useMockQuery';
import { formatDate } from '@shared/utils/format';
import useGo from '../../../hooks/useGo';
import useChild from '../../../hooks/useChild';
import { videos, videoTopics } from '../../../data/content';
import s from '../learn.module.css';
import c from '../../../components/Card/screen.module.css';

export const meta = { id: 'P-18', title: 'Learn (Blessings YouTube Videos)', path: 'learn', section: 'Learn', header: 'root', tabBar: true, tab: 'learn', states: ['default', 'loading', 'error'] };

export default function P18Learn() {
  const go = useGo();
  const { child, recommended } = useChild();
  const [topic, setTopic] = useState('All');
  const [term, setTerm] = useState('');
  const q = useMockQuery(() => videos);
  return (
    <MobileScreen>
      <div className={s.search}><Input icon={IconSearch} placeholder="Search videos" value={term} onChange={(e) => setTerm(e.target.value)} /></div>
      <StateView q={q} rows={6}>{(list) => (
        <>
          {!term && recommended.length > 0 && (
            <>
              <SectionTitle>Recommended for {child.name.split(' ')[0]}</SectionTitle>
              <div className={s.rail}>{recommended.map((v) => <button key={v.id} className={s.railItem} onClick={() => go(`video/${v.id}`)}><VideoThumb video={v} /><b>{v.title}</b></button>)}</div>
            </>
          )}
          <div className={c.chips}>{['All', ...videoTopics].map((t) => <Chip key={t} active={topic === t} onClick={() => setTopic(t)}>{t}</Chip>)}</div>
          {list.filter((v) => (topic === 'All' || v.topic === topic) && v.title.toLowerCase().includes(term.toLowerCase())).map((v) => (
            <button key={v.id} className={s.row} onClick={() => go(`video/${v.id}`)}>
              <span className={s.rowThumb}><VideoThumb video={v} size="sm" /></span>
              <span className={s.rowBody}><b>{v.title}</b><span>{formatDate(v.date)} · {v.views} views</span><span className={s.tags}><Badge tone="brand">{v.topic}</Badge>{v.isNew && <Badge tone="info">New</Badge>}</span></span>
            </button>
          ))}
          <p className={s.sample}>New videos from @BLESSINGSMANINDER appear here automatically. Titles shown are samples.</p>
        </>
      )}</StateView>
    </MobileScreen>
  );
}
