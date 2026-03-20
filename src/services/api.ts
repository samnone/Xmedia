
export interface UserProfile {
  uid: string;
  username: string;
  role: 'admin' | 'user';
  status: 'active' | 'inactive';
  isSetup?: boolean;
  permissions?: {
    images: boolean;
    videos: boolean;
    audio: boolean;
    all: boolean;
  };
}

export interface Playlist {
  id: string;
  name: string;
  ownerId: string;
  files: string[];
}

export interface FileItem {
  name: string;
  isDirectory: boolean;
  size: number;
  mtime: string;
  type: string;
}

export interface Settings {
  networkMode: 'local' | 'real';
}

const API_BASE = '/api';

async function request(path: string, options: RequestInit = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || 'Request failed');
  }
  return res.json();
}

export const api = {
  auth: {
    status: () => request('/auth/status'),
    login: (credentials: any) => request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
    logout: () => request('/auth/logout', { method: 'POST' }),
    me: () => request('/auth/me'),
  },
  admin: {
    listUsers: () => request('/admin/users'),
    createUser: (user: any) => request('/admin/users', { method: 'POST', body: JSON.stringify(user) }),
    updateUser: (id: string, data: any) => request(`/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    deleteUser: (id: string) => request(`/admin/users/${id}`, { method: 'DELETE' }),
  },
  playlists: {
    list: () => request('/playlists'),
    create: (data: { name: string; files?: string[] }) => request('/playlists', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => request(`/playlists/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) => request(`/playlists/${id}`, { method: 'DELETE' }),
  },
  nas: {
    list: (path: string) => request(`/files?path=${encodeURIComponent(path)}`),
    mkdir: (path: string, name: string) => request('/mkdir', { method: 'POST', body: JSON.stringify({ path, name }) }),
    delete: (path: string) => request(`/files?path=${encodeURIComponent(path)}`, { method: 'DELETE' }),
    upload: async (path: string, file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(`${API_BASE}/upload?path=${encodeURIComponent(path)}`, {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) throw new Error('Upload failed');
      return res.json();
    },
  },
  settings: {
    get: () => request('/settings'),
    update: (data: any) => request('/settings', { method: 'POST', body: JSON.stringify(data) }),
  },
};
