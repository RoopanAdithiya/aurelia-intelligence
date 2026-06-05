import axios from "axios";

// ─── Axios Instance ───────────────────────────────────────────────────────────

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:8000/api/v1",
  headers: { "Content-Type": "application/json" },
});

// Attach JWT on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// On 401, clear token and redirect to login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

// ─── Auth ─────────────────────────────────────────────────────────────────────

export const authApi = {
  register: (data) =>
    api.post("/auth/register", data).then((r) => r.data),

  login: (data) =>
    api.post("/auth/login", data).then((r) => r.data),
};

// ─── Documents ────────────────────────────────────────────────────────────────

export const documentsApi = {
  getFile: (id) => api.get(`/documents/${id}/file`, { responseType: 'blob' }).then(r => r.data),
  list: (params) =>
    api.get("/documents", { params }).then((r) => r.data),

  get: (id) =>
    api.get(`/documents/${id}`).then((r) => r.data),

  upload: (formData, onProgress) =>
    api
      .post("/documents/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (e) => {
          if (onProgress) onProgress(Math.round((e.loaded * 100) / e.total));
        },
      })
      .then((r) => r.data),

  delete: (id) =>
    api.delete(`/documents/${id}`).then((r) => r.data),

  // Processing status for a document version
  processingStatus: (documentId) =>
    api.get(`/documents/${documentId}/status`).then((r) => r.data),

  getById: (id) => api.get(`/documents/${id}`).then(r => r.data),
  getContent: (id) => api.get(`/documents/${id}/content`).then(r => r.data),
  getClassification: (id) => api.get(`/documents/${id}/classification`).then(r => r.data),
  getExtraction: (id) => api.get(`/documents/${id}/extraction`).then(r => r.data),
  getChunks: (id) => api.get(`/documents/${id}/chunks`).then(r => r.data),
  getJobs: (id) => api.get(`/documents/${id}/jobs`).then(r => r.data),
};

// ─── Extractions ──────────────────────────────────────────────────────────────

export const extractionsApi = {
  get: (documentId) =>
    api.get(`/documents/${documentId}/extractions`).then((r) => r.data),
};

// ─── Search ───────────────────────────────────────────────────────────────────

export const searchApi = {
  semantic: (data) =>
    api.post("/search/semantic", data).then((r) => r.data),
  keyword: (data) =>
  api.post("/search/keyword", data).then((r) => r.data),
};

// ─── Chat ─────────────────────────────────────────────────────────────────────

export const chatApi = {
  ask: (documentId, data) =>
    api.post(`/chat/${documentId}`, data).then((r) => r.data),

  listSessions: (documentId) =>
    api.get(`/chat/${documentId}/sessions`).then((r) => r.data),

  getSession: (sessionId) =>
    api.get(`/chat/sessions/${sessionId}`).then((r) => r.data),
};

// ─── Export ───────────────────────────────────────────────────────────────────

export const exportApi = {
  // Returns a blob — caller handles download
  json: (documentId) =>
    api
      .get(`/export/${documentId}/json`, { responseType: "blob" })
      .then((r) => r.data),

  csv: (documentId) =>
    api
      .get(`/export/${documentId}/csv`, { responseType: "blob" })
      .then((r) => r.data),

  xlsx: (documentId) =>
    api
      .get(`/export/${documentId}/xlsx`, { responseType: "blob" })
      .then((r) => r.data),
};

// ─── Audit Logs ───────────────────────────────────────────────────────────────

export const auditApi = {
  list: (params) =>
    api.get("/audit/logs", { params }).then((r) => r.data),
};

// ─── Helper: trigger browser file download from blob ─────────────────────────

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default api;
