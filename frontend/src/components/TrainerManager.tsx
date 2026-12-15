import { useState } from 'react';
import { Pencil, Plus, Trash2, Upload, UserCheck, X } from 'lucide-react';
import { apiFetch } from '../api';
import { compressImageToDataUrl } from '../utils/imageCompress';
import type { TrainerProfile } from './TrainerShowcase';

interface TrainerManagerProps {
  trainers: TrainerProfile[];
  onUpdated: (nextTrainers: TrainerProfile[]) => void;
  onNotify: (type: 'ok' | 'err', text: string) => void;
}

const emptyForm = {
  name: '',
  designation: '',
  specialty: '',
  experience: '',
  bio: '',
  photoUrl: '',
};

export default function TrainerManager({
  trainers,
  onUpdated,
  onNotify,
}: TrainerManagerProps) {
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, 900, 0.84);
      setForm((prev) => ({ ...prev, photoUrl: compressed }));
      onNotify('ok', 'Trainer photo compressed & ready to save.');
    } catch (err: any) {
      onNotify('err', err.message);
    }
  }

  function startEdit(t: TrainerProfile) {
    setEditingId(t.id);
    setForm({
      name: t.name,
      designation: t.designation,
      specialty: t.specialty || '',
      experience: t.experience || '',
      bio: t.bio || '',
      photoUrl: t.photoUrl || '',
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.designation.trim()) {
      onNotify('err', 'Trainer name and designation are required.');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        const res = await apiFetch<{ trainers: TrainerProfile[] }>(`/admin/trainers/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(form),
        });
        onUpdated(res.trainers);
        onNotify('ok', `Updated coach profile for ${form.name}.`);
      } else {
        const res = await apiFetch<{ trainers: TrainerProfile[] }>('/admin/trainers', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        onUpdated(res.trainers);
        onNotify('ok', `Added ${form.name} to coaching team.`);
      }
      cancelEdit();
    } catch (err: any) {
      onNotify('err', err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string, name: string) {
    const prev = trainers;
    onUpdated(trainers.filter((t) => t.id !== id));
    if (editingId === id) cancelEdit();
    try {
      const res = await apiFetch<{ trainers: TrainerProfile[] }>(`/admin/trainers/${id}`, {
        method: 'DELETE',
      });
      onUpdated(res.trainers);
      onNotify('ok', `Removed ${name} from trainers.`);
    } catch (err: any) {
      onUpdated(prev);
      onNotify('err', `${err.message || 'Could not remove trainer.'} Reverted.`);
    }
  }

  return (
    <div className="panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span className="stat-icon-chip">
          <UserCheck size={18} />
        </span>
        <div>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Trainers &amp; Coaching Team</h2>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            Manage trainer photos, designations, certifications, and bios shown on the Landing Page &amp; Member Home.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        style={{
          padding: 16,
          borderRadius: 'var(--radius-md)',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
            gap: 12,
          }}
        >
          <label className="field">
            <span className="field-label">Trainer Name</span>
            <input
              className="input"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Vikramaditya Singh"
            />
          </label>
          <label className="field">
            <span className="field-label">Designation / Role</span>
            <input
              className="input"
              required
              value={form.designation}
              onChange={(e) => setForm({ ...form, designation: e.target.value })}
              placeholder="e.g. Head Strength Coach"
            />
          </label>
          <label className="field">
            <span className="field-label">Specialty</span>
            <input
              className="input"
              value={form.specialty}
              onChange={(e) => setForm({ ...form, specialty: e.target.value })}
              placeholder="e.g. Powerlifting & Barbell Form"
            />
          </label>
          <label className="field">
            <span className="field-label">Experience &amp; Certifications</span>
            <input
              className="input"
              value={form.experience}
              onChange={(e) => setForm({ ...form, experience: e.target.value })}
              placeholder="e.g. 10 yrs · CSCS, NIS"
            />
          </label>
        </div>

        <label className="field">
          <span className="field-label">Bio / Details</span>
          <textarea
            className="input"
            rows={2}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            placeholder="Brief coaching background, achievements, and focus areas..."
          />
        </label>

        <div
          style={{
            display: 'flex',
            gap: 10,
            flexWrap: 'wrap',
            alignItems: 'flex-end',
          }}
        >
          <label className="field" style={{ flex: '1 1 240px' }}>
            <span className="field-label">Trainer Photo URL (or upload file)</span>
            <input
              className="input"
              value={form.photoUrl.startsWith('data:') ? 'Uploaded portrait ready' : form.photoUrl}
              onChange={(e) => setForm({ ...form, photoUrl: e.target.value })}
              placeholder="https://... or upload portrait"
            />
          </label>
          <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
            <Upload size={14} />
            Upload Photo
            <input
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              style={{ display: 'none' }}
            />
          </label>
          <button type="submit" disabled={saving} className="btn btn-primary btn-sm">
            <Plus size={14} />
            {saving ? 'Saving...' : editingId ? 'Update Trainer' : 'Add Trainer'}
          </button>
          {editingId && (
            <button type="button" onClick={cancelEdit} className="btn btn-ghost btn-sm">
              <X size={14} />
              Cancel
            </button>
          )}
        </div>
      </form>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))',
          gap: 14,
        }}
      >
        {trainers.map((t) => (
          <div key={t.id} className="panel" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            {t.photoUrl && (
              <img
                src={t.photoUrl}
                alt={t.name}
                style={{ width: '100%', height: 170, objectFit: 'cover', objectPosition: 'center top', display: 'block' }}
              />
            )}
            <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>{t.name}</div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--accent)' }}>
                    {t.designation}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    onClick={() => startEdit(t)}
                    className="btn btn-secondary btn-sm"
                    aria-label={`Edit ${t.name}`}
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(t.id, t.name)}
                    className="btn btn-danger btn-sm"
                    aria-label={`Delete ${t.name}`}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
              {t.experience && (
                <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>{t.experience}</div>
              )}
              {t.bio && (
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  {t.bio}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
