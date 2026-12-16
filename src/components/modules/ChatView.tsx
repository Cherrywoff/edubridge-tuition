import React, { useEffect, useRef, useState } from 'react';
import { Check, CheckCheck, MessageSquare, Send } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getMessages, markMessagesRead, sendChatMessage } from '../../services/dataService';
import { ChatMessage } from '../../types';
import { Badge, FileAttachmentList, FilePicker, PageHeader, TimestampDisplay } from '../common/UI';

export const ChatView: React.FC = () => {
  const { role, subjects, filesMap, refreshAll, showToast, dataRevision } = useApp();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [topicTag, setTopicTag] = useState('General');
  const [attachments, setAttachments] = useState<File[]>([]);
  const [filterTopic, setFilterTopic] = useState('ALL');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!role) return;
    getMessages().then(async (msgs) => {
      setMessages(msgs);
      const hasUnread = msgs.some((m) => (role === 'teacher' ? !m.readByTeacher : !m.readByStudent));
      if (hasUnread) {
        await markMessagesRead(role);
        refreshAll();
      }
    });
  }, [role, dataRevision, refreshAll]);

  if (!role) return null;

  const topicOptions = ['General', ...subjects.map((s) => `Doubt — ${s.name}`), 'Homework', 'Exam Prep'];
  const filtered = messages
    .filter((m) => filterTopic === 'ALL' || m.topicTag === filterTopic)
    .slice()
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [filtered.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await sendChatMessage(role, text, topicTag, attachments);
      setText('');
      setAttachments([]);
      const updated = await getMessages();
      setMessages(updated);
      await refreshAll();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Chat & Doubt Discussion"
        subtitle="Private teacher–student messaging with topic tags, attachments, and dual timezone timestamps (local offline store, real-time sync ready)."
      />

      <div className="card" style={{ marginBottom: '1rem', display: 'flex', gap: '0.65rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>Filter Conversation:</span>
        <select className="select" style={{ width: 240 }} value={filterTopic} onChange={(e) => setFilterTopic(e.target.value)}>
          <option value="ALL">All Messages & Doubts</option>
          {topicOptions.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      <div className="card" style={{ marginBottom: '1rem', maxHeight: '52vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
            <MessageSquare size={32} />
            <p>No messages yet. Ask a doubt or send a class update below.</p>
          </div>
        ) : (
          filtered.map((m) => {
            const isMine = m.senderRole === role;
            const readByOther = m.senderRole === 'teacher' ? m.readByStudent : m.readByTeacher;
            return (
              <div
                key={m.id}
                style={{
                  alignSelf: isMine ? 'flex-end' : 'flex-start',
                  maxWidth: '82%',
                  background: isMine ? 'var(--primary-soft)' : 'var(--bg-app)',
                  border: `1px solid ${isMine ? 'var(--primary)' : 'var(--border)'}`,
                  borderRadius: 14,
                  padding: '0.75rem 0.95rem',
                }}
              >
                <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', marginBottom: '0.3rem', flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '0.82rem', color: m.senderRole === 'teacher' ? 'var(--primary)' : 'var(--emerald)' }}>
                    {m.senderRole === 'teacher' ? 'Radheya (Teacher)' : 'Rudra (IHS Dubai)'}
                  </strong>
                  <Badge variant="slate">{m.topicTag}</Badge>
                </div>
                {m.text && <div style={{ whiteSpace: 'pre-wrap', fontSize: '0.94rem' }}>{m.text}</div>}
                <FileAttachmentList fileIds={m.attachmentFileIds} filesMap={filesMap} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginTop: '0.4rem' }}>
                  <TimestampDisplay utcIso={m.createdAt} role={role} />
                  {isMine && (
                    <span style={{ fontSize: '0.75rem', color: readByOther ? 'var(--primary)' : 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      {readByOther ? <><CheckCheck size={13} /> Read</> : <><Check size={13} /> Sent</>}
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form className="card" onSubmit={handleSend}>
        <div className="grid-2" style={{ marginBottom: '0.5rem' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Topic / Doubt Tag</label>
            <select className="select" value={topicTag} onChange={(e) => setTopicTag(e.target.value)}>
              {topicOptions.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Message</label>
          <textarea
            className="textarea"
            rows={2}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write a message or explain your doubt..."
          />
        </div>
        <FilePicker
          accept="image/*,application/pdf,audio/*"
          label="Attach Question Photo / Notes / Audio (optional)"
          files={attachments}
          onChange={setAttachments}
        />
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.75rem' }}>
          <button type="submit" className="btn btn-primary">
            <Send size={15} /> Send Message
          </button>
        </div>
      </form>
    </div>
  );
};
