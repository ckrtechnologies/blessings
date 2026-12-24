// A-22 Learn Videos — matches prototype/admin-panel/features/learn/screens/A22Videos.jsx
import { IconRefresh } from '@tabler/icons-react';
import { Badge, Button, DataTable } from '../../../shared/ui/index.js';
import { useGetVideosQuery, usePatchVideoMutation, useSyncVideosMutation } from '../api.js';

export default function A22Videos() {
  const { data, isLoading } = useGetVideosQuery();
  const [patchVideo] = usePatchVideoMutation();
  const [syncVideos, { isLoading: syncing }] = useSyncVideosMutation();

  const columns = [
    { key: 'title', label: 'Video Title', render: (r) => <strong>{r.title}</strong> },
    { key: 'topic', label: 'Topic', render: (r) => r.topic || 'General' },
    { key: 'isShort', label: 'Type', render: (r) => <Badge tone="info">{r.isShort ? 'Short' : 'Video'}</Badge> },
    { key: 'pinned', label: 'Pinned', render: (r) => (r.pinned ? <Badge tone="success">Pinned</Badge> : '—') },
    {
      key: 'hidden',
      label: 'Visibility',
      render: (r) => <Badge tone={r.hidden ? 'warning' : 'success'}>{r.hidden ? 'Hidden' : 'Visible'}</Badge>,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <Button
            variant="secondary"
            style={{ height: 28, padding: '0 8px', fontSize: 11 }}
            onClick={(e) => {
              e.stopPropagation();
              patchVideo({ id: r.id, pinned: !r.pinned });
            }}
          >
            {r.pinned ? 'Unpin' : 'Pin'}
          </Button>
          <Button
            variant="secondary"
            style={{ height: 28, padding: '0 8px', fontSize: 11 }}
            onClick={(e) => {
              e.stopPropagation();
              patchVideo({ id: r.id, hidden: !r.hidden });
            }}
          >
            {r.hidden ? 'Show' : 'Hide'}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Button onClick={() => syncVideos()} loading={syncing}>
          <IconRefresh size={16} /> Sync YouTube Now
        </Button>
      </div>

      {isLoading ? (
        <div style={{ padding: 24 }}>Loading Learn videos…</div>
      ) : (
        <DataTable
          columns={columns}
          rows={data?.data || []}
          exportName="blessings-videos"
          searchPlaceholder="Search video title or topic…"
          emptyText="No YouTube videos synced yet."
        />
      )}
    </div>
  );
}
