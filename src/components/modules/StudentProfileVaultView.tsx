import React, { useEffect, useState } from 'react';
import { Cake, Lock, Save, Sparkles, UserCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getStudentProfiles, saveStudentProfile } from '../../services/dataService';
import { StudentPrivateProfile } from '../../types';
import { Badge, EmptyState, PageHeader } from '../common/UI';

export const StudentProfileVaultView: React.FC = () => {
  const { role, birthdayStatus, refreshAll, showToast, dataRevision } = useApp();
  const [profile, setProfile] = useState<StudentPrivateProfile | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!role || isDirty) return;
    getStudentProfiles(role)
      .then((list) => {
        setProfile(
          list[0] ?? {
            id: 'student-rudra',
            fullName: 'Rudra',
            nickname: 'Rudra',
            grade: 'Class 6',
            schoolName: 'The Indian High School (IHS), Dubai',
            cityCountry: 'Dubai, UAE',
            timezone: 'Asia/Dubai',
            dateOfBirth: '2014-01-01',
            parentName: '',
            parentContact: '',
            hobbiesAndInterests: '',
            learningStyleNotes: '',
            privateTeacherNotes: '',
            birthdayWishMessage: 'Happy Birthday Rudra!',
            previewBirthdayCelebration: false,
            updatedAt: new Date().toISOString(),
          }
        );
        setError(null);
      })
      .catch((err) => setError((err as Error).message));
  }, [role, dataRevision, isDirty]);

  const updateField = <K extends keyof StudentPrivateProfile>(
    key: K,
    value: StudentPrivateProfile[K]
  ) => {
    setIsDirty(true);
    setProfile((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  if (error || role !== 'teacher') {
    return (
      <EmptyState
        icon={<Lock size={36} color="var(--rose)" />}
        title="Teacher-Only Private Vault"
        description={error || 'Student personal information and birthday records are strictly private to the teacher.'}
      />
    );
  }

  if (!profile) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveStudentProfile(role, profile);
      setIsDirty(false);
      await refreshAll();
      showToast('Private student profile & birthday settings saved.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Private Student Profile & Birthday Vault"
        subtitle="Teacher-only record of student birthday, parent contacts, hobbies, and private notes. Multi-student ready for future expansion."
      />

      <div className="card" style={{ marginBottom: '1.25rem', borderColor: birthdayStatus.isBirthdayToday ? '#F59E0B' : 'var(--border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Cake size={28} color="#F59E0B" />
            <div>
              <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>
                {birthdayStatus.isBirthdayToday
                  ? `Today is ${profile.nickname || profile.fullName}'s Birthday Celebration!`
                  : birthdayStatus.daysUntilBirthday !== null
                    ? `${profile.nickname || profile.fullName}'s birthday is in ${birthdayStatus.daysUntilBirthday} day(s)`
                    : 'Set Date of Birth below to track upcoming birthday'}
              </div>
              <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                When the student&apos;s birthday arrives (Dubai time), their portal automatically displays falling glitter, festive bunting, and your birthday message.
              </div>
            </div>
          </div>
          <Badge variant={birthdayStatus.isBirthdayToday ? 'amber' : 'blue'}>
            <Sparkles size={12} /> {birthdayStatus.isBirthdayToday ? 'Celebration Active' : 'Reminder Armed'}
          </Badge>
        </div>
      </div>

      <form className="card" onSubmit={handleSave}>
        <h3 className="card-title" style={{ marginBottom: '1rem' }}>
          <UserCheck size={18} color="var(--primary)" /> Student Details (Teacher Private Record)
        </h3>

        <div className="grid-3">
          <div className="form-group">
            <label className="form-label">Student Full Name *</label>
            <input
              className="input"
              required
              value={profile.fullName}
              onChange={(e) => updateField('fullName', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">First Name / Nickname (used in Greeting)</label>
            <input
              className="input"
              value={profile.nickname}
              onChange={(e) => updateField('nickname', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Date of Birth (Birthday Reminder) *</label>
            <input
              type="date"
              className="input"
              required
              value={profile.dateOfBirth}
              onChange={(e) => updateField('dateOfBirth', e.target.value)}
            />
          </div>
        </div>

        <div className="grid-3">
          <div className="form-group">
            <label className="form-label">Class / Grade</label>
            <input
              className="input"
              value={profile.grade}
              onChange={(e) => updateField('grade', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">School Name</label>
            <input
              className="input"
              value={profile.schoolName}
              onChange={(e) => updateField('schoolName', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">City &amp; Country</label>
            <input
              className="input"
              value={profile.cityCountry}
              onChange={(e) => updateField('cityCountry', e.target.value)}
            />
          </div>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Parent / Guardian Name (Private)</label>
            <input
              className="input"
              value={profile.parentName}
              onChange={(e) => updateField('parentName', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Parent Contact / WhatsApp (Private)</label>
            <input
              className="input"
              value={profile.parentContact}
              onChange={(e) => updateField('parentContact', e.target.value)}
            />
          </div>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Hobbies &amp; Interests (Great for Bonus Lectures)</label>
            <textarea
              className="textarea"
              rows={2}
              value={profile.hobbiesAndInterests}
              onChange={(e) => updateField('hobbiesAndInterests', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Learning Style Notes (Private)</label>
            <textarea
              className="textarea"
              rows={2}
              value={profile.learningStyleNotes}
              onChange={(e) => updateField('learningStyleNotes', e.target.value)}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" style={{ color: 'var(--rose)' }}>Private Teacher Notes (Never visible to student)</label>
          <textarea
            className="textarea"
            rows={2}
            value={profile.privateTeacherNotes}
            onChange={(e) => updateField('privateTeacherNotes', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Special Birthday Message Shown to Student on Birthday</label>
          <textarea
            className="textarea"
            rows={2}
            value={profile.birthdayWishMessage}
            onChange={(e) => updateField('birthdayWishMessage', e.target.value)}
          />
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '1rem', fontWeight: 600, color: 'var(--amber)' }}>
          <input
            type="checkbox"
            checked={profile.previewBirthdayCelebration}
            onChange={(e) => updateField('previewBirthdayCelebration', e.target.checked)}
          />
          Test / Preview Birthday Glitter Celebration in Student Mode (even if DOB is another day)
        </label>

        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.75rem' }}>
          {isDirty && <Badge variant="amber">Unsaved changes (auto-refresh paused on form)</Badge>}
          <button type="submit" className="btn btn-primary">
            <Save size={15} /> Save Private Student Profile
          </button>
        </div>
      </form>
    </div>
  );
};
