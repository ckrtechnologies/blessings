import { useEffect, useRef, useState } from 'react';
import { IconPlus } from '@tabler/icons-react';
import Avatar from '../../ui/Avatar';
import s from './TimeGrid.module.css';

const START_MIN = 9 * 60; // 9:00 am
const END_MIN = 18 * 60; // 6:00 pm
const PX_PER_MIN = 1.8; // 30 min = 54px, 60 min = 108px

export const minToTimeStr = (mins) => {
  const clamped = Math.max(START_MIN, Math.min(END_MIN, mins));
  let h = Math.floor(clamped / 60);
  const m = clamped % 60;
  const ap = h >= 12 ? 'pm' : 'am';
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2, '0')} ${ap}`;
};

// Assign side-by-side columns per connected overlap cluster (like Google Calendar)
function layoutEvents(events) {
  const sorted = [...events].sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin);
  const clusters = [];
  let curCluster = [];
  let clusterEnd = -1;

  for (const ev of sorted) {
    if (curCluster.length && ev.startMin >= clusterEnd) {
      clusters.push(curCluster);
      curCluster = [];
      clusterEnd = -1;
    }
    curCluster.push(ev);
    clusterEnd = Math.max(clusterEnd, ev.endMin);
  }
  if (curCluster.length) clusters.push(curCluster);

  const out = [];
  for (const cluster of clusters) {
    const laneEnds = [];
    const placed = cluster.map((ev) => {
      let lane = laneEnds.findIndex((end) => end <= ev.startMin);
      if (lane === -1) {
        lane = laneEnds.length;
        laneEnds.push(ev.endMin);
      } else {
        laneEnds[lane] = ev.endMin;
      }
      return { ...ev, lane };
    });
    const lanes = Math.max(1, laneEnds.length);
    for (const p of placed) out.push({ ...p, lanes });
  }
  return out;
}

export default function TimeGrid({ columns, slotMinutes = 30, minColWidth = 175, isSlotOpen, onSlotClick, onEventClick, onResizeEnd, onEventDrop }) {
  const [drag, setDrag] = useState(null);
  const [movingEv, setMovingEv] = useState(null);
  const [dropSlot, setDropSlot] = useState(null);
  const dragRef = useRef(null);
  dragRef.current = drag;

  useEffect(() => {
    if (!drag) return;
    const onMove = (e) => {
      const cur = dragRef.current;
      if (!cur) return;
      const deltaMin = Math.round((e.clientY - cur.startY) / PX_PER_MIN);
      const nextEnd = Math.max(cur.startMin + 15, Math.min(END_MIN, cur.origEndMin + deltaMin));
      setDrag((d) => (d ? { ...d, curEndMin: nextEnd } : null));
    };
    const onUp = () => {
      const cur = dragRef.current;
      if (cur && cur.curEndMin !== cur.origEndMin && onResizeEnd) {
        onResizeEnd(cur.meta, minToTimeStr(cur.curEndMin), cur.curEndMin - cur.startMin);
      }
      setDrag(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [!!drag, onResizeEnd]);

  const slots = [];
  for (let m = START_MIN; m < END_MIN; m += slotMinutes) slots.push(m);
  const totalHeight = (END_MIN - START_MIN) * PX_PER_MIN;
  const slotHeight = slotMinutes * PX_PER_MIN;

  const colLayouts = columns.map((col) => {
    const laid = layoutEvents(col.events || []);
    const maxLanes = laid.reduce((mx, ev) => Math.max(mx, ev.lanes || 1), 1);
    return { col, laid, maxLanes };
  });
  const gridCols = columns.length === 1
    ? '80px minmax(360px, 1fr)'
    : `80px ${colLayouts.map(({ maxLanes }) => `minmax(${Math.max(minColWidth, maxLanes * 155)}px, 1fr)`).join(' ')}`;

  return (
    <div className={s.wrap}>
      <div className={s.grid} style={{ gridTemplateColumns: gridCols }}>
        <div className={s.corner}>TIME</div>
        {columns.map((col) => (
          <div key={col.key} className={[s.head, col.isToday ? s.headOn : ''].join(' ')}>
            <b>{col.title}</b>
            <small>{col.sub}</small>
          </div>
        ))}

        <div className={s.timeCol} style={{ height: totalHeight }}>
          {slots.map((m) => (
            <div key={m} className={s.timeCell} style={{ height: slotHeight }}>
              <span>{minToTimeStr(m)}</span>
            </div>
          ))}
        </div>

        {colLayouts.map(({ col, laid }) => {
          return (
            <div key={col.key} className={s.dayCol} style={{ height: totalHeight }}>
              {slots.map((m) => {
                const open = isSlotOpen ? isSlotOpen(col, m) : true;
                const isHover = open && dropSlot && dropSlot.colKey === col.key && dropSlot.min === m;
                return (
                  <div
                    key={m}
                    className={[s.slotRow, !open ? s.slotClosed : ''].join(' ')}
                    style={{
                      height: slotHeight,
                      ...(isHover ? { background: 'rgba(20, 127, 125, 0.14)', outline: '1.5px dashed #147F7D', outlineOffset: -2 } : {}),
                    }}
                    onDragOver={(e) => {
                      if (!open || !movingEv || !onEventDrop) return;
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (!dropSlot || dropSlot.colKey !== col.key || dropSlot.min !== m) {
                        setDropSlot({ colKey: col.key, min: m });
                      }
                    }}
                    onDragLeave={() => {
                      if (dropSlot && dropSlot.colKey === col.key && dropSlot.min === m) {
                        setDropSlot(null);
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (open && movingEv && onEventDrop) {
                        onEventDrop(movingEv.meta, col.date || col.key, minToTimeStr(m), col);
                      }
                      setMovingEv(null);
                      setDropSlot(null);
                    }}
                  >
                    {open ? (
                      <button type="button" className={s.freeBtn} onClick={() => onSlotClick(col, minToTimeStr(m))}>
                        <IconPlus size={12} /> Free
                      </button>
                    ) : (
                      <span className={s.closedLbl}>Not available</span>
                    )}
                  </div>
                );
              })}

              {laid.map((ev) => {
                const isDragging = drag?.id === ev.id;
                const endMin = isDragging ? drag.curEndMin : ev.endMin;
                const top = Math.max(0, (ev.startMin - START_MIN) * PX_PER_MIN);
                const height = Math.max(24, (endMin - ev.startMin) * PX_PER_MIN - 2);
                const widthPct = 100 / ev.lanes;
                const leftPct = ev.lane * widthPct;
                const canMove = !ev.muted && !!onEventDrop;
                return (
                  <div
                    key={ev.id}
                    draggable={canMove}
                    onDragStart={(e) => {
                      if (!canMove) return;
                      e.dataTransfer.setData('text/plain', String(ev.id));
                      e.dataTransfer.effectAllowed = 'move';
                      setMovingEv(ev);
                    }}
                    onDragEnd={() => {
                      setMovingEv(null);
                      setDropSlot(null);
                    }}
                    title={`${ev.title} · ${ev.sub} (${minToTimeStr(ev.startMin)} – ${minToTimeStr(endMin)})`}
                    className={[s.event, ev.tone === 'amber' ? s.eventAmber : '', ev.muted ? s.eventMuted : '', isDragging ? s.eventDrag : ''].join(' ')}
                    style={{
                      top,
                      height,
                      left: `calc(${leftPct}% + 2px)`,
                      width: `calc(${widthPct}% - 4px)`,
                      cursor: canMove ? 'grab' : 'pointer',
                      opacity: movingEv?.id === ev.id ? 0.5 : undefined,
                    }}
                    onClick={() => !drag && onEventClick(ev.meta)}
                  >
                    <div className={s.evBody}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
                        {(ev.avatarId || ev.avatarName) && (
                          <span style={{ display: 'inline-flex', flex: 'none', transform: 'scale(0.8)', transformOrigin: 'left center', marginRight: -3 }}>
                            <Avatar id={ev.avatarId || ev.id} name={ev.avatarName || ev.title} size="xs" />
                          </span>
                        )}
                        <b className={s.evTitle}>{ev.title}</b>
                        {ev.badge && (
                          <span
                            title={ev.badgeTitle || ''}
                            style={{
                              marginLeft: 'auto',
                              flex: 'none',
                              fontSize: 10,
                              fontWeight: 700,
                              lineHeight: 1,
                              padding: '2px 5px',
                              borderRadius: 4,
                              background: ev.badgeTone === 'red' ? '#FEE2E2' : ev.badgeTone === 'amber' ? '#FEF3C7' : '#DCFCE7',
                              color: ev.badgeTone === 'red' ? '#991B1B' : ev.badgeTone === 'amber' ? '#92400E' : '#166534',
                              border: '1px solid currentColor',
                            }}
                          >
                            {ev.badge}
                          </span>
                        )}
                      </div>
                      {height >= 36 && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
                          {(ev.secondaryAvatarId || ev.secondaryAvatarName) && (
                            <span style={{ display: 'inline-flex', flex: 'none', transform: 'scale(0.75)', transformOrigin: 'left center', marginRight: -4 }}>
                              <Avatar id={ev.secondaryAvatarId} name={ev.secondaryAvatarName} role="teacher" size="xs" />
                            </span>
                          )}
                          <span className={s.evSub}>{ev.sub}</span>
                        </div>
                      )}
                      {height >= 50 && <span className={s.evTime}>{minToTimeStr(ev.startMin)} – {minToTimeStr(endMin)}</span>}
                    </div>
                    {!ev.muted && onResizeEnd && (
                      <div
                        className={s.resizeHandle}
                        draggable={false}
                        onDragStart={(e) => { e.preventDefault(); e.stopPropagation(); }}
                        title="Drag to adjust duration"
                        onClick={(e) => e.stopPropagation()}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          setDrag({ id: ev.id, startY: e.clientY, startMin: ev.startMin, origEndMin: ev.endMin, curEndMin: ev.endMin, meta: ev.meta });
                        }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
