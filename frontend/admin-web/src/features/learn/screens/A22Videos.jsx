import { useMemo, useState } from 'react';
import { IconEye, IconEyeOff, IconPin, IconPinnedOff, IconRefresh, IconSearch } from '@tabler/icons-react';
import { Badge, Button, Chip } from '@shared/ui';
import useToast from '@shared/hooks/useToast';
import { getApiErrorMessage } from '@shared/utils/errorMessage';
import DataTable from '@shared/web/DataTable';
import { useGetVideosQuery, usePatchVideoMutation, useSyncVideosMutation } from '../../../store/adminApi';
import s from '@shared/web/page.module.css';

export const meta = { id: 'A-22', title: 'Learn Videos', path: 'videos', section: 'Setup', states: ['default', 'loading', 'error'] };

export default function A22Videos() {
  const toast = useToast();
  const [term, setTerm] = useState('');
  const [filter, setFilter] = useState('all');

  const vidQ = useGetVideosQuery();
  const [patchVideo, { isLoading: patching }] = usePatchVideoMutation();
  const [syncVideos, { isLoading: syncing }] = useSyncVideosMutation();

  const rows = useMemo(() => {
    const list = Array.isArray(vidQ.data) ? vidQ.data : vidQ.data?.items || [];
    const q = term.trim().toLowerCase();
    return list.filter((v) => {
      if (filter === 'pinned' && !v.pinned) return false;
      if (filter === 'hidden' && !v.hidden) return false;
      if (filter === 'visible' && v.hidden) return false;
      if (q && !`${v.title || ''} ${v.topic || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [vidQ.data, filter, term]);

  const toggle = async (v, patch, msg) => {
    try {
      await patchVideo({ id: v.id, ...patch }).unwrap();
      toast(msg);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to update video'));
    }
  };

  return (
    <DataTable
      q={vidQ}
      rows={rows}
      title={`Learn Videos (${rows.length})`}
      activeFilterCount={(term.trim() ? 1 : 0) + (filter !== 'all' ? 1 : 0)}
      columns={[
        { key: 'sno', label: 'S.No', sort: false, render: (_r, i) => i + 1 },
        { key: 'title', label: 'Title', render: (v) => <b>{v.title}</b> },
        { key: 'topic', label: 'Topic', render: (v) => <Badge tone="brand">{v.topic || 'General'}</Badge> },
        { key: 'isShort', label: 'Format', render: (v) => (v.isShort ? 'Short' : 'Video') },
        { key: 'pinned', label: 'Pinned', render: (v) => <Badge tone={v.pinned ? 'accent' : 'neutral'}>{v.pinned ? 'Pinned' : 'No'}</Badge> },
        { key: 'hidden', label: 'Visibility', render: (v) => <Badge tone={v.hidden ? 'danger' : 'success'}>{v.hidden ? 'Hidden' : 'Visible'}</Badge> },
        {
          key: 'actions',
          label: 'Actions',
          sort: false,
          render: (v) => (
            <span style={{ display: 'inline-flex', gap: 6 }}>
              <Button size="xs" block={false} variant="outline" disabled={patching} onClick={() => toggle(v, { pinned: !v.pinned }, v.pinned ? 'Unpinned video' : 'Pinned video')}>
                {v.pinned ? <IconPinnedOff size={13} /> : <IconPin size={13} />}
                {v.pinned ? 'Unpin' : 'Pin'}
              </Button>
              <Button size="xs" block={false} variant="outline" disabled={patching} onClick={() => toggle(v, { hidden: !v.hidden }, v.hidden ? 'Video visible' : 'Video hidden')}>
                {v.hidden ? <IconEye size={13} /> : <IconEyeOff size={13} />}
                {v.hidden ? 'Show' : 'Hide'}
              </Button>
            </span>
          ),
        },
      ]}
      toolbar={
        <>
          <Button
            size="sm"
            block={false}
            loading={syncing}
            disabled={syncing}
            onClick={async () => {
              try {
                await syncVideos().unwrap();
                toast('Synced YouTube Learn library');
              } catch (err) {
                toast.error(getApiErrorMessage(err, 'Unable to sync YouTube videos'));
              }
            }}
          >
            <IconRefresh size={15} />Sync YouTube
          </Button>
          <label className={s.search}>
            <IconSearch size={16} />
            <input placeholder="Search video title or topic…" value={term} onChange={(e) => setTerm(e.target.value)} />
          </label>
          {[
            ['all', 'All'],
            ['visible', 'Visible'],
            ['pinned', 'Pinned'],
            ['hidden', 'Hidden'],
          ].map(([val, lbl]) => (
            <Chip key={val} active={filter === val} onClick={() => setFilter(val)}>{lbl}</Chip>
          ))}
        </>
      }
      empty="No videos synced yet"
      emptyText="Click Sync YouTube to fetch videos from the configured channel."
    />
  );
}
