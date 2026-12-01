'use client';

import { useRef, useState } from 'react';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

async function compressImageIfNeeded(file) {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error('Only JPEG, PNG, or WebP images are supported.');
  }
  if (file.size > MAX_BYTES) {
    throw new Error('Image must be 5 MB or smaller.');
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      if (scale === 1 && file.size <= 450 * 1024) {
        resolve(file);
        return;
      }

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const outputMime = file.type === 'image/png' ? 'image/webp' : file.type;
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          const ext = outputMime.split('/')[1] || 'webp';
          const renamed = file.name.replace(/\.[^.]+$/, '') + '.' + ext;
          resolve(new File([blob], renamed, { type: outputMime }));
        },
        outputMime,
        0.86
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode selected image.'));
    };
    img.src = objectUrl;
  });
}

export default function ImageUploadField({ label = 'Image', value, onChange, folder = 'portfolio', error }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const handleFile = async (e) => {
    const raw = e.target.files?.[0];
    e.target.value = '';
    if (!raw) return;

    setUploadError('');
    setUploading(true);
    try {
      const processed = await compressImageIfNeeded(raw);
      const form = new FormData();
      form.append('file', processed);
      form.append('folder', folder);

      const res = await fetch('/api/admin/upload', { method: 'POST', body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      onChange?.(data.url);
    } catch (err) {
      setUploadError(err?.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="admin-upload-block">
      <div className="admin-upload-head">
        <span>{label}</span>
        <div className="admin-upload-actions">
          <button
            type="button"
            className="button button-secondary"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? 'Compressing & Uploading…' : value ? 'Replace image' : 'Upload image'}
          </button>
          {value && (
            <button
              type="button"
              className="button button-ghost"
              disabled={uploading}
              onClick={() => onChange?.('')}
            >
              Remove
            </button>
          )}
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={handleFile}
      />

      {value && (
        <div className="admin-upload-preview">
          <img src={value} alt={label} />
          <input
            type="text"
            value={value}
            onChange={(e) => onChange?.(e.target.value)}
            aria-label={`${label} URL`}
          />
        </div>
      )}

      {!value && (
        <label className="admin-field">
          <input
            type="text"
            value={value ?? ''}
            onChange={(e) => onChange?.(e.target.value)}
            placeholder="/assets/... or https://... (optional)"
          />
        </label>
      )}

      {(uploadError || error) && <em className="admin-field-error">{uploadError || error}</em>}
    </div>
  );
}
