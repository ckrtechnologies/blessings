import { useParams } from 'react-router-dom';
import { IconUserHeart, IconBrandYoutube } from '@tabler/icons-react';
import { Badge, Button, SectionTitle, VideoThumb } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useToast from '@shared/hooks/useToast';
import { formatDate } from '@shared/utils/format';
import useGo from '../../../hooks/useGo';
import useChild from '../../../hooks/useChild';
import { videos } from '../../../data/content';
import s from '../learn.module.css';
import c from '../../../components/Card/screen.module.css';

export const meta = { id: 'P-19', title: 'Video Player', path: 'video', section: 'Learn', header: 'stack', appTitle: 'Learn', back: 'learn', tabBar: false, states: ['default'] };

export default function P19VideoPlayer() {
  const { '*': id } = useParams();
  const go = useGo();
  const toast = useToast();
  const { child, recommended } = useChild();
  const v = videos.find((x) => x.id === id) || videos[0];
  const rec = recommended.some((x) => x.id === v.id);
  return (
    <MobileScreen>
      <div className={s.player} onClick={() => toast('Playing in YouTube player')}><VideoThumb video={v} size="lg" /></div>
      <div className={[c.pad, c.stack].join(' ')}>
        <h1 className={s.vTitle}>{v.title}</h1>
        <span className={s.vMeta}>Ms Maninder Kaur · {formatDate(v.date)} · {v.views} views · {v.mins} min</span>
        <span className={s.tags}><Badge tone="brand">{v.topic}</Badge>{v.isNew && <Badge tone="info">New</Badge>}</span>
        {rec && <div className={s.recNote}><IconUserHeart size={20} />Recommended for {child.name.split(' ')[0]} by {child.therapies ? 'the centre and therapist' : 'the centre'}. Try this activity for 10 minutes daily.</div>}
        <Button variant="outline" onClick={() => toast('Opens the YouTube app')}><IconBrandYoutube size={20} />Watch on YouTube</Button>
      </div>
      <SectionTitle>More videos</SectionTitle>
      {videos.filter((x) => x.id !== v.id).slice(0, 4).map((x) => (
        <button key={x.id} className={s.row} onClick={() => go(`video/${x.id}`)}>
          <span className={s.rowThumb}><VideoThumb video={x} size="sm" /></span>
          <span className={s.rowBody}><b>{x.title}</b><span>{x.topic} · {x.mins} min</span></span>
        </button>
      ))}
    </MobileScreen>
  );
}
