import { getBasePath } from './router';

export const API_BASE = `${getBasePath()}/api`;
export const ROLE_LABELS = { koordinator: 'Koordinator', kaprodi: 'Kaprodi', mentor: 'Mentor', mahasiswa: 'Mahasiswa' };

export function fileUrl(url = '') {
  return url.startsWith('./api/') ? `${getBasePath()}/${url.slice(2)}` : url;
}

export async function request(endpoint, body = null, periodId = '', signal) {
  const res = await fetch(`${API_BASE}/${endpoint}${periodId ? `?periodId=${encodeURIComponent(periodId)}` : ''}`, {
    method: body === null ? 'GET' : 'POST', credentials: 'include', signal,
    headers: { 'X-OCEP-Request': '1', ...(body === null || body instanceof FormData ? {} : { 'Content-Type': 'application/json' }) },
    body: body === null ? undefined : body instanceof FormData ? body : JSON.stringify({ ...body, ...(periodId ? { periodId } : {}) }),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.ok) {
    const error = new Error(json?.error || 'Layanan belum dapat diakses. Silakan coba kembali.');
    error.status = res.status;
    throw error;
  }
  return json;
}

export async function publicPeriods() {
  try { return await request('public.php'); } catch { return { ok: false, periods: [] }; }
}

export async function upload(file, folder, periodId) {
  const form = new FormData();
  form.append('file', file);
  form.append('folder', folder);
  return request('upload.php', form, periodId);
}
