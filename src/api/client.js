const ENV_API_URL = import.meta.env.VITE_API_URL;
const PROD_FALLBACK_API = 'https://beautynhairacademynsalon-backend.onrender.com/api';

function resolveApiBase() {
  if (
    import.meta.env.DEV &&
    typeof window !== 'undefined' &&
    /^(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3})$/.test(
      window.location.hostname
    ) &&
    ENV_API_URL &&
    /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.|10\.)/.test(ENV_API_URL)
  ) {
    return `http://${window.location.hostname}:5000/api`;
  }
  return ENV_API_URL || PROD_FALLBACK_API;
}

export const API_BASE = resolveApiBase();

export async function apiFetch(path, options = {}) {
  const token = localStorage.getItem('bnh_admin_token');
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function uploadMedia(file) {
  const formData = new FormData();
  formData.append('file', file);
  return apiFetch('/admin/upload', {
    method: 'POST',
    body: formData
  });
}
