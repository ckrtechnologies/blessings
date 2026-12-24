import { IconBrandYoutube, IconCalendarOff, IconCircleCheck, IconForms, IconHelpCircle, IconSparkles } from '@tabler/icons-react';
import { Avatar, Badge, Button, SectionTitle, StateView, ListRow } from '@shared/ui';
import MobileScreen from '@shared/layout/MobileScreen';
import useMockQuery from '@shared/hooks/useMockQuery';
import useComingSoon from '@shared/hooks/useComingSoon';
import { formatINR, formatDate, monthLabel } from '@shared/utils/format';
import avatars from '@shared/assets/avatars';
import { VideoThumb } from '@shared/ui';
import useYoutubeFeed from '@shared/hooks/useYoutubeFeed';
import LockedTile from '../../../components/LockedTile';
import useGo from '../../../hooks/useGo';
import useChild from '../../../hooks/useChild';
import { quickActions } from '../data/actions';
import s from '../home.module.css';
import c from '../../../components/Card/screen.module.css';

export const meta = { id: 'P-04', title: 'Home', path: 'home', section: 'Home', header: 'root', tabBar: true, tab: 'home', states: ['default', 'loading', 'error'] };

export default function P04Home() {
  const go = useGo();
  const soon = useComingSoon();
  const b = useChild();
  const { videosOnly } = useYoutubeFeed();
  const q = useMockQuery(() => b, [b.child.id, b.isGuest, b.totalDue, b.todaySessions.length, b.summary.hoursDone]);
  const curMonth = monthLabel(b.todayIso.slice(0, 7));

  if (b.isGuest) {
    return (
      <MobileScreen sunken>
        <div className={s.childCard}>
          <Avatar id="parent" name={b.guestUser?.name || 'Guest'} size="lg" />
          <div>
            <div className={s.cName}>Welcome, {b.guestUser?.name || 'Guest'}</div>
            <div className={s.cMeta}>{b.guestUser?.phone} · Guest Walkthrough</div>
            <div className={s.tags}><Badge tone="brand">Guest Access</Badge></div>
          </div>
        </div>

        <div className={s.due}>
          <div className={s.dueTop}><span>Blessings · Center for Special Education</span><Badge>Karnal</Badge></div>
          <span className={s.dueAmt} style={{ fontSize: 18 }}>Speech · OT · Behaviour · Special Ed</span>
          <span className={s.dueTop}>Watch our educational videos or submit an enquiry for an OPD visit with Ms Maninder Kaur.</span>
          <button className={s.dueBtn} onClick={() => go('enquiry')}>Submit Admission Enquiry</button>
        </div>

        <SectionTitle>Walkthrough</SectionTitle>
        <ListRow icon={IconBrandYoutube} tone="accent" title="Educational Videos (Learn)" subtitle="Watch therapy guides, shorts, playlists & courses" onClick={() => go('learn')} />
        <ListRow icon={IconForms} tone="success" title="Book an OPD / Admission Enquiry" subtitle="Send your child's details directly to Front Desk" onClick={() => go('enquiry')} />
        <ListRow icon={IconHelpCircle} title="Centre Address & Timings" subtitle="Model Town, Karnal · contact & support" onClick={() => go('help')} />
        <ListRow icon={IconSparkles} title="Already admitted?" subtitle="Log in with your registered mobile number" onClick={() => { b.exitGuest(); go('login'); }} />

        <SectionTitle action="See all" onAction={() => go('learn')}>Latest on Learn</SectionTitle>
        <div className={s.rail}>{videosOnly.slice(0, 4).map((v) => <button key={v.id} className={s.railItem} onClick={() => go(`video/${v.id}`)}>{v.thumbnail ? <img src={v.thumbnail} alt={v.title} style={{ width: 160, height: 90, objectFit: 'cover', borderRadius: 10, display: 'block' }} /> : <VideoThumb video={v.fallbackVideo || v} />}<b>{v.title}</b></button>)}</div>
      </MobileScreen>
    );
  }

  return (
    <MobileScreen sunken>
      <StateView q={q} rows={7}>{(d) => (
        <>
          <div className={s.childCard}>
            <Avatar id={d.child.avatar || d.child.id} name={d.child.name} size="lg" />
            <div>
              <div className={s.cName}>{d.child.name}</div>
              <div className={s.cMeta}>{d.child.adm} · {d.child.age} yrs · {d.child.hours} hrs/day plan</div>
              <div className={s.tags}>{d.therapies.map((t) => <Badge key={`${t.id}-${t.therapist.id}`} tone="brand">{t.name}</Badge>)}</div>
            </div>
          </div>
          {d.totalDue > 0 ? (
            <div className={s.due}>
              <div className={s.dueTop}><span>Fee due · {monthLabel(d.dues[0].month)}</span><Badge>{d.dues.some((x) => x.status === 'Overdue') ? 'Overdue' : 'Due'}</Badge></div>
              <span className={s.dueAmt}>{formatINR(d.totalDue)}</span>
              <span className={s.dueTop}>Due by {formatDate(d.dues[0].due)}{d.dues.length > 1 ? ` · ${d.dues.length} months pending` : ''}</span>
              <button className={s.dueBtn} onClick={() => go('pay')}>Pay now</button>
            </div>
          ) : (
            <div className={s.paid}><IconCircleCheck size={26} />All fees paid. Thank you!</div>
          )}
          <button className={s.hours} onClick={() => go('attendance')}>
            <div className={s.hTop}>{curMonth} hours<span>{d.summary.hoursDone} / {d.summary.hoursPlan} hrs</span></div>
            <div className={s.bar}><i style={{ width: `${d.summary.hoursPlan ? Math.min(100, Math.round((d.summary.hoursDone / d.summary.hoursPlan) * 100)) : 0}%` }} /></div>
            <div className={s.hSub}>{d.summary.attended} days attended · {d.summary.absent} absent · {d.summary.cancelled} cancelled</div>
          </button>
          <SectionTitle action="Week" onAction={() => go('sessions')}>Today's sessions</SectionTitle>
          {d.todaySessions.length ? d.todaySessions.map((x) => (
            <ListRow key={`${x.start}-${x.therapy}`} avatar={avatars[x.therapistObj?.avatar] || avatars[x.therapist]} title={`${x.start} – ${x.end}`} subtitle={`${x.therapyName} · ${x.therapistObj.name}`} onClick={() => go('sessions')} />
          )) : <ListRow icon={IconCalendarOff} title="No sessions scheduled today" subtitle="Tap Week to view all scheduled sessions" onClick={() => go('sessions')} />}
          <ListRow icon={IconCalendarOff} title="Book PTM with Manpreet Ma'am" subtitle="Check live free slots & schedule a meeting" onClick={() => go('book-ptm')} />
          <SectionTitle>Quick actions</SectionTitle>
          <div className={c.grid4}>
            {quickActions.map((a) => <LockedTile key={a.label} {...a} onClick={() => (a.phase ? soon({ title: a.label, phase: a.phase, note: a.note }) : go(a.path))} />)}
          </div>
          <SectionTitle action="See all" onAction={() => go('learn')}>New on Learn</SectionTitle>
          <div className={s.rail}>{videosOnly.slice(0, 4).map((v) => <button key={v.id} className={s.railItem} onClick={() => go(`video/${v.id}`)}>{v.thumbnail ? <img src={v.thumbnail} alt={v.title} style={{ width: 160, height: 90, objectFit: 'cover', borderRadius: 10, display: 'block' }} /> : <VideoThumb video={v.fallbackVideo || v} />}<b>{v.title}</b></button>)}</div>
        </>
      )}</StateView>
    </MobileScreen>
  );
}
