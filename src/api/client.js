const API_BASE =
  import.meta.env.VITE_API_URL ||
  'https://beautynhairacademynsalon-backend.onrender.com/api';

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
