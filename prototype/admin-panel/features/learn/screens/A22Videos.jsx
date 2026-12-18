import { useState } from 'react';
import { IconPlus, IconTrash } from '@tabler/icons-react';
import { Badge, Button, Input, Modal } from '@shared/ui';
import useMockQuery from '@shared/hooks/useMockQuery';
import useToast from '@shared/hooks/useToast';
import PageHeader from '@shared/web/PageHeader';
import DataTable from '@shared/web/DataTable';
import { Section } from '@shared/web/FormGrid';
import SearchSelect from '@shared/web/SearchSelect/SearchSelect';
import { videoTopics } from '../../../data/content';
import p from '@shared/web/page.module.css';

export const meta = { id: 'A-22', title: 'Learn Videos', path: 'videos', section: 'Setup', states: ['default', 'loading', 'empty'] };

export default function A22Videos() {
  const toast = useToast();
  const [list, setList] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', topic: videoTopics[0] || 'Speech', url: '', duration: '4 min' });

  const q = useMockQuery(() => list, [list]);

  const add = () => {
    if (!form.title.trim()) return;
    setList((prev) => [{ id: `VID-${Date.now()}`, ...form, title: form.title.trim() }, ...prev]);
    setOpen(false);
    setForm({ title: '', topic: videoTopics[0] || 'Speech', url: '', duration: '4 min' });
    toast('Learn video added');
  };

  const cols = [
    { key: 'sno', label: 'S.No', sort: false, render: (_v, i) => <span className={p.muted}>{i + 1}</span> },
    { key: 'title', label: 'Video Title', render: (v) => <b>{v.title}</b> },
    { key: 'topic', label: 'Topic', render: (v) => <Badge>{v.topic}</Badge> },
    { key: 'duration', label: 'Duration', render: (v) => v.duration },
    { key: 'url', label: 'YouTube Link', render: (v) => v.url || '—' },
    { key: 'act', label: 'Actions', num: true, sort: false, render: (v) => <button type="button" className={p.tblBtn} onClick={() => setList((prev) => prev.filter((x) => x.id !== v.id))}><IconTrash size={14} />Remove</button> },
  ];

  return (
    <>
      <PageHeader
        title="Learn Videos"
        desc="Curated parent guidance videos shown in the Parent App Learn tab."
        actions={<Button size="sm" block={false} onClick={() => setOpen(true)}><IconPlus size={18} />Add video</Button>}
      />
      <DataTable q={q} columns={cols} rows={list} empty="No Learn videos added yet" emptyText="Click Add video to publish parent guidance videos." />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add Learn video"
        width="sm"
        footer={<><Button size="sm" block={false} variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button size="sm" block={false} disabled={!form.title.trim()} onClick={add}>Add video</Button></>}
      >
        <Section title="Video details">
          <Input label="Title *" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Home speech exercises" />
          <SearchSelect label="Topic" value={form.topic} onChange={(v) => setForm((f) => ({ ...f, topic: v }))} options={(videoTopics || ['Speech', 'OT', 'Behaviour']).map((t) => ({ value: t, label: t }))} />
          <Input label="YouTube URL" value={form.url} onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))} placeholder="https://youtube.com/watch?v=..." />
          <Input label="Duration" value={form.duration} onChange={(e) => setForm((f) => ({ ...f, duration: e.target.value }))} />
        </Section>
      </Modal>
    </>
  );
}
