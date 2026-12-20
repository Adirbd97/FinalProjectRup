import axios from 'axios';

const API_BASE = '';
export const currentUser = async () => (await api.get('/api/user/me')).data;
export const logOut = async () => api.post('/api/user/logout');
export const currentConversation = async () => (await api.get('/api/chat/current')).data;
const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const loginUser = async (email, password) => {
  const response = await api.post('/api/user/login', { email, password });
  return response.data;
};

export const registerUser = async (userData) => {
  const response = await api.post('/api/user/register', userData);
  return response.data;
};

export const sendChatMessage = async (message, userId, history = [], language, persona) => {
  const response = await api.post('/api/chat', { message, userId, history, language, persona });
  return response.data;
};

export const fetchAdminStats = async () => {
  const response = await api.get(`/api/admin/sessions`);
  return response.data;
};

export const getTtsAudio = async (text, voice, speed) => {
  const response = await fetch(`${API_BASE}/api/tts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, voice, speed }),
  });
  if (!response.ok) throw new Error('TTS Failed');
  // Keep the server's real content type (audio/mpeg) so playback works across browsers.
  return await response.blob();
};

export const getSttTranscript = async (audioBlob, language = 'he') => {
  const form = new FormData();
  form.append('audio', audioBlob, 'speech.webm');
  form.append('language', language);
  const response = await fetch(`${API_BASE}/api/stt`, {
    method: 'POST',
    body: form,
  });
  if (!response.ok) throw new Error('STT Failed');
  const data = await response.json();
  return data.transcript;
};

export const endSession = async (userId) => {
  await api.post('/api/chat/end', { userId });
};

export const submitFeedback = async (userId, question, answer, rating) => {
  await api.post('/api/chat/feedback', { userId, question, answer, rating });
};

// --- Admin: self-improving RAG review ---
export const fetchLearningQueue = async () => {
  const response = await api.get(`/api/admin/learning`);
  return response.data;
};

export const approveLearningCandidate = async (id, fact, category) => {
  const response = await api.post(`/api/admin/learning/${id}/approve`, { fact, category });
  return response.data;
};

export const rejectLearningCandidate = async (id) => {
  const response = await api.post(`/api/admin/learning/${id}/reject`);
  return response.data;
};

export const fetchLearnedFacts = async () => {
  const response = await api.get(`/api/admin/knowledge/learned`);
  return response.data;
};

export const pruneLearnedFact = async (id) => {
  const response = await api.delete(`/api/admin/knowledge/${id}`);
  return response.data;
};
