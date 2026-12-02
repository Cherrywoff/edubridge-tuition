import React, { useEffect, useState } from 'react';
import { Calendar, Edit3, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { deleteTimetableSlot, getTimetable, saveTimetableSlot } from '../../services/dataService';
import { TimetableSlot } from '../../types';
import { DAYS_OF_WEEK } from '../../utils/time';
import { Badge, ConfirmModal, PageHeader } from '../common/UI';

export const TimetableView: React.FC = () => {
  const { role, subjects, refreshAll, showToast, dataRevision } = useApp();
  const [slots, setSlots] = useState<TimetableSlot[]>([]);
  const [showForm, setShowForm] = useState(false);

  const [editId, setEditId] = useState<string | undefined>();
  const [dayOfWeek, setDayOfWeek] = useState('1');
  const [startTime, setStartTime] = useState('17:30');
  const [endTime, setEndTime] = useState('18:30');
  const [subjectId, setSubjectId] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('60');
  const [remarks, setRemarks] = useState('');
  const [cancelled, setCancelled] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<TimetableSlot | null>(null);

  useEffect(() => {
    getTimetable().then(setSlots);
  }, [dataRevision]);

  useEffect(() => {
    if (!subjectId && subjects.length) setSubjectId(subjects[0].id);
  }, [subjects, subjectId]);

  if (!role) return null;

  const subMap = new Map(subjects.map((s) => [s.id, s]));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveTimetableSlot(role, {
        id: editId,
        dayOfWeek: Number(dayOfWeek),
        startTime,
        endTime,
        subjectId,
        durationMinutes: Number(durationMinutes),
        remarks,
        cancelled,
        cancelReason,
      });
      setEditId(undefined);
      setRemarks('');
      setCancelled(false);
      setCancelReason('');
      setShowForm(false);
      await refreshAll();
      showToast('Timetable updated.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Weekly Timetable & Class Schedule"
        subtitle="All times shown in Dubai GST (1.5 hours behind India IST). Only teacher can edit or cancel classes."
        actions={
          role === 'teacher' ? (
            <button
              className="btn btn-primary"
              onClick={() => {
                setEditId(undefined);
                setCancelled(false);
                setCancelReason('');
                setRemarks('');
                setShowForm((v) => !v);
              }}
            >
              <Plus size={16} /> Add Class Slot
            </button>
          ) : undefined
        }
      />

      {showForm && role === 'teacher' && (
        <form className="card" style={{ marginBottom: '1.25rem' }} onSubmit={handleSave}>
          <h3 style={{ marginTop: 0 }}>{editId ? 'Update Scheduled Class' : 'Add Weekly Class Slot'}</h3>
          <div className="grid-4">
            <div className="form-group">
              <label className="form-label">Day of Week</label>
              <select className="select" value={dayOfWeek} onChange={(e) => setDayOfWeek(e.target.value)}>
                {DAYS_OF_WEEK.map((d, idx) => <option key={d} value={idx}>{d}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Subject</label>
              <select className="select" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Start Time (Dubai)</label>
              <input type="time" className="input" value={startTime} onChange={(e) => setStartTime(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">End Time (Dubai)</label>
              <input type="time" className="input" value={endTime} onChange={(e) => setEndTime(e.target.value)} required />
            </div>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Duration (minutes)</label>
              <input type="number" className="input" min={15} value={durationMinutes} onChange={(e) => setDurationMinutes(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Additional Remarks</label>
              <input className="input" value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="e.g., Algebra & Problem Solving" />
            </div>
          </div>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '0.85rem', flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, color: 'var(--rose)' }}>
              <input type="checkbox" checked={cancelled} onChange={(e) => setCancelled(e.target.checked)} />
              Mark Class Cancelled
            </label>
            {cancelled && (
              <input
                className="input"
                style={{ flex: '1 1 260px' }}
                placeholder="Reason for cancellation..."
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
              />
            )}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Schedule</button>
          </div>
        </form>
      )}

      <div className="grid-3">
        {DAYS_OF_WEEK.map((dayName, dayIdx) => {
          const daySlots = slots.filter((s) => s.dayOfWeek === dayIdx);
          return (
            <div key={dayName} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Calendar size={16} color="var(--primary)" /> {dayName}
                </h3>
                <Badge variant="slate">{daySlots.length} class{daySlots.length === 1 ? '' : 'es'}</Badge>
              </div>
              {daySlots.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', margin: 0 }}>No class scheduled.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  {daySlots.map((slot) => {
                    const sub = subMap.get(slot.subjectId);
                    return (
                      <div
                        key={slot.id}
                        style={{
                          padding: '0.7rem',
                          borderRadius: 10,
                          border: `1px solid ${slot.cancelled ? 'var(--rose)' : 'var(--border)'}`,
                          background: slot.cancelled ? 'var(--rose-soft)' : 'var(--bg-app)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
                          <div>
                            <div style={{ fontWeight: 700 }}>{sub?.name ?? 'Subject'}</div>
                            <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                              {slot.startTime} – {slot.endTime} ({slot.durationMinutes} mins)
                            </div>
                          </div>
                          {slot.cancelled && <Badge variant="red">Cancelled</Badge>}
                        </div>
                        {slot.remarks && <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 4 }}>{slot.remarks}</div>}
                        {slot.cancelled && slot.cancelReason && (
                          <div style={{ fontSize: '0.8rem', color: 'var(--rose)', marginTop: 4 }}>Reason: {slot.cancelReason}</div>
                        )}
                        {role === 'teacher' && (
                          <div style={{ display: 'flex', gap: '0.35rem', marginTop: '0.5rem' }}>
                            <button
                              className="btn btn-outline btn-sm"
                              onClick={() => {
                                setEditId(slot.id);
                                setDayOfWeek(String(slot.dayOfWeek));
                                setStartTime(slot.startTime);
                                setEndTime(slot.endTime);
                                setSubjectId(slot.subjectId);
                                setDurationMinutes(String(slot.durationMinutes));
                                setRemarks(slot.remarks);
                                setCancelled(slot.cancelled);
                                setCancelReason(slot.cancelReason);
                                setShowForm(true);
                              }}
                            >
                              <Edit3 size={12} /> Edit
                            </button>
                            <button className="btn btn-ghost btn-sm" style={{ color: 'var(--rose)' }} onClick={() => setDeleteTarget(slot)}>
                              <Trash2 size={12} />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Remove Timetable Slot"
        message="Remove this scheduled class from the weekly timetable?"
        confirmLabel="Remove"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteTimetableSlot(role, deleteTarget.id);
            setDeleteTarget(null);
            await refreshAll();
            showToast('Timetable slot removed.', 'success');
          }
        }}
      />
    </div>
  );
};
