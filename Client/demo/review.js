const key = 'FinalProjectRup:demo:v1';
const blank = () => ({ conversations: [], queue: [], facts: [], currentId: null, turns: [], ratings: {} });
let state;
try { state = JSON.parse(sessionStorage.getItem(key)) || blank(); }
catch { state = blank(); }

function save() {
  try { sessionStorage.setItem(key, JSON.stringify(state)); } catch { /* Keep the live tab usable. */ }
}
export function resetDemo() { state = blank(); save(); }
export function turns() { return state.turns; }
export function ratings() { return state.ratings; }
export function newConversation() { state.currentId = null; state.turns = []; state.ratings = {}; save(); }

export function addExchange(question, answer, category, lang, source) {
  if (!state.currentId) {
    state.currentId = crypto.randomUUID();
    state.conversations.unshift({ id: state.currentId, question, userName: lang === 'he' ? 'אורח' : 'ضيف' });
    state.conversations.length = Math.min(state.conversations.length, 50);
  }
  const record = state.conversations.find(row => row.id === state.currentId);
  Object.assign(record, { result: answer, date: new Date().toISOString() });
  state.turns.push({ id: crypto.randomUUID(), question, answer, category, lang, source });
  state.turns = state.turns.slice(-60);
  save();
}

export function rate(turn, value, item) {
  if (state.ratings[turn.id]) return;
  state.ratings[turn.id] = value;
  if (value === 'up' && item && ![...state.queue, ...state.facts].some(row =>
    row.category === item.category && row.question === turn.question && row.lang === turn.lang)) {
    state.queue.unshift({ id: turn.id, question: turn.question, answer: turn.answer, lang: turn.lang,
      fact: item[turn.lang], category: item.category });
  }
  save();
}
export const fetchAdminStats = async () => state.conversations.slice();
export const fetchLearningQueue = async () => state.queue.slice();
export const fetchLearnedFacts = async () => state.facts.slice();
export function approved(question, lang) {
  const normalize = text => text.trim().replace(/[?؟!.]+$/g, '').trim().toLowerCase();
  return state.facts.find(row => row.lang === lang && normalize(row.question) === normalize(question));
}
export async function approveLearningCandidate(_, id) {
  const row = state.queue.find(candidate => candidate.id === id);
  if (!row) return;
  state.facts.unshift({ ...row, factText: row.fact });
  state.queue = state.queue.filter(candidate => candidate.id !== id);
  save();
}
export async function rejectLearningCandidate(_, id) { state.queue = state.queue.filter(row => row.id !== id); save(); }
export async function pruneLearnedFact(_, id) { state.facts = state.facts.filter(row => row.id !== id); save(); }
