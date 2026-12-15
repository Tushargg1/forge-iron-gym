import { useState } from 'react';
import { ImagePlus, Trash2, Upload } from 'lucide-react';
import { apiFetch } from '../api';

export interface GalleryImage {
  id: string;
  title: string;
  caption?: string;
  url: string;
}

interface GymGalleryManagerProps {
  images: GalleryImage[];
  onUpdated: (nextImages: GalleryImage[]) => void;
  onNotify: (type: 'ok' | 'err', text: string) => void;
}

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxW = 1200;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function GymGalleryManager({
  images,
  onUpdated,
  onNotify,
}: GymGalleryManagerProps) {
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [url, setUrl] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file);
      setUrl(compressed);
      if (!title.trim()) {
        setTitle(file.name.replace(/\.[^.]+$/, ''));
      }
      onNotify('ok', 'Photo ready. Enter title/caption and click Add Gym Photo.');
    } catch (err: any) {
      onNotify('err', err.message);
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !url.trim()) {
      onNotify('err', 'Please provide both a title and an image file or URL.');
      return;
    }
    setSaving(true);
    try {
      const res = await apiFetch<{ galleryImages: GalleryImage[] }>('/admin/gallery', {
        method: 'POST',
        body: JSON.stringify({ title, caption, url }),
      });
      onUpdated(res.galleryImages);
      setTitle('');
      setCaption('');
      setUrl('');
      onNotify('ok', 'Gym photo added to public & member showcase.');
    } catch (err: any) {
      onNotify('err', err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const prev = images;
    onUpdated(images.filter((g) => g.id !== id));
    try {
      const res = await apiFetch<{ galleryImages: GalleryImage[] }>(`/admin/gallery/${id}`, {
        method: 'DELETE',
      });
      onUpdated(res.galleryImages);
      onNotify('ok', 'Gym photo removed.');
    } catch (err: any) {
      onUpdated(prev);
      onNotify('err', `${err.message || 'Could not remove photo.'} Reverted — please try again.`);
    }
  }

  return (
    <div className="panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span className="stat-icon-chip">
          <ImagePlus size={18} />
        </span>
        <div>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Gym Photo Gallery</h2>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            Upload club photos or paste image URLs to showcase your gym on the Landing Page and Member Home.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleAdd}
        style={{
          padding: 16,
          borderRadius: 'var(--radius-md)',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
          gap: 12,
          alignItems: 'end',
        }}
      >
        <label className="field">
          <span className="field-label">Photo Title</span>
          <input
            className="input"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Olympic Lifting Bays"
          />
        </label>
        <label className="field">
          <span className="field-label">Short Caption (optional)</span>
          <input
            className="input"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="e.g. Competition Eleiko & Rogue barbells"
          />
        </label>
        <label className="field">
          <span className="field-label">Image URL (or upload file)</span>
          <input
            className="input"
            value={url.startsWith('data:') ? 'Uploaded image ready' : url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://... or upload below"
          />
        </label>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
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
            {saving ? 'Adding...' : 'Add Gym Photo'}
          </button>
        </div>
      </form>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))',
          gap: 14,
        }}
      >
        {images.map((img) => (
          <div key={img.id} className="panel" style={{ overflow: 'hidden' }}>
            <img
              src={img.url}
              alt={img.title}
              style={{ width: '100%', height: 150, objectFit: 'cover', display: 'block' }}
            />
            <div style={{ padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{img.title}</div>
                {img.caption && (
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                    {img.caption}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleDelete(img.id)}
                className="btn btn-danger btn-sm"
                aria-label={`Delete ${img.title}`}
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
