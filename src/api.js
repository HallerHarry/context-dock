const BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json();
}

export const api = {
  getStats: () => request('/stats'),
  getGoals: (category) => request(`/goals${category ? `?category=${category}` : ''}`),
  createGoal: (data) => request('/goals', { method: 'POST', body: data }),
  getProjects: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/projects${q ? `?${q}` : ''}`);
  },
  getProject: (id) => request(`/projects/${id}`),
  createProject: (data) => request('/projects', { method: 'POST', body: data }),
  updateProject: (id, data) => request(`/projects/${id}`, { method: 'PUT', body: data }),
  deleteProject: (id) => request(`/projects/${id}`, { method: 'DELETE' }),
  getNotes: (projectId) => request(`/projects/${projectId}/notes`),
  createNote: (projectId, data) => request(`/projects/${projectId}/notes`, { method: 'POST', body: data }),
  updateNote: (id, data) => request(`/notes/${id}`, { method: 'PUT', body: data }),
  deleteNote: (id) => request(`/notes/${id}`, { method: 'DELETE' }),
  getSessions: (projectId) => request(`/projects/${projectId}/sessions`),
  startSession: (projectId) => request(`/projects/${projectId}/sessions/start`, { method: 'POST' }),
  stopSession: (id) => request(`/sessions/${id}/stop`, { method: 'PUT' }),
  getBriefing: (projectId) => request('/ai/briefing', { method: 'POST', body: { project_id: projectId } }),
  parsePaste: (projectId, text) => request('/ai/parse-paste', { method: 'POST', body: { project_id: projectId, text } }),
};
