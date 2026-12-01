import {
  jsonNoStore,
  requireAdminUser,
  verifyCsrfOrigin
} from '../../../../lib/auth';
import {
  deleteMediaObject,
  insertRow,
  isMediaStorageConfigured,
  uploadMediaObject
} from '../../../../lib/supabase';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp']
]);

function matchesMagicBytes(buf, mime) {
  if (buf.length < 12) return false;
  if (mime === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === 'image/png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mime === 'image/webp') {
    return (
      buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
      buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50
    );
  }
  return false;
}

export async function POST(request) {
  if (!verifyCsrfOrigin(request)) {
    return jsonNoStore({ error: 'Invalid request origin.' }, { status: 403 });
  }
  const admin = await requireAdminUser();
  if (!admin) {
    return jsonNoStore({ error: 'Unauthorized: admin session required.' }, { status: 401 });
  }
  if (!isMediaStorageConfigured()) {
    return jsonNoStore({ error: 'Media storage is not configured (set Supabase keys or BLOB_READ_WRITE_TOKEN).' }, { status: 503 });
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    return jsonNoStore({ error: 'Expected multipart form data.' }, { status: 400 });
  }

  const file = form.get('file');
  const folder = String(form.get('folder') || 'uploads')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 32) || 'uploads';

  if (!(file instanceof File) || file.size === 0) {
    return jsonNoStore({ error: 'Please select an image file.' }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return jsonNoStore({ error: 'Image must be 5 MB or smaller.' }, { status: 400 });
  }
  const ext = ALLOWED_MIME.get(file.type);
  if (!ext) {
    return jsonNoStore({ error: 'Only JPEG, PNG, or WebP images are allowed.' }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!matchesMagicBytes(bytes, file.type)) {
    return jsonNoStore({ error: 'File contents do not match the declared image format.' }, { status: 400 });
  }

  const safeSlug = file.name
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'media';
  const objectPath = `${folder}/${Date.now()}-${safeSlug}.${ext}`;

  try {
    const url = await uploadMediaObject(objectPath, bytes, file.type);
    await insertRow('admin_audit_logs', {
      actor_email: admin.email,
      section_key: 'media',
      action: 'upload',
      target_id: objectPath,
      summary: `Uploaded ${file.name} (${Math.round(file.size / 1024)} KB)`,
      order_index: 0,
      published: true
    }).catch(() => {});
    return jsonNoStore({ ok: true, url, path: objectPath });
  } catch (err) {
    return jsonNoStore({ error: err?.message || 'Upload failed.' }, { status: 500 });
  }
}

export async function DELETE(request) {
  if (!verifyCsrfOrigin(request)) {
    return jsonNoStore({ error: 'Invalid request origin.' }, { status: 403 });
  }
  const admin = await requireAdminUser();
  if (!admin) {
    return jsonNoStore({ error: 'Unauthorized: admin session required.' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const objectPath = String(searchParams.get('path') || '').trim();
  if (!objectPath || objectPath.includes('..')) {
    return jsonNoStore({ error: 'Valid storage object path required.' }, { status: 400 });
  }

  await deleteMediaObject(objectPath);
  return jsonNoStore({ ok: true });
}
