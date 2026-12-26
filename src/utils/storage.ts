import { SessionRecord } from './types';

const STORAGE_KEY = 'ergovision_sessions_v1';
const MAX_SESSIONS = 40;

export function loadSessions(): SessionRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SessionRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveSession(record: SessionRecord): SessionRecord[] {
  const existing = loadSessions().filter((s) => s.id !== record.id);
  const next = [record, ...existing].slice(0, MAX_SESSIONS);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function deleteSession(id: string): SessionRecord[] {
  const next = loadSessions().filter((s) => s.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function clearAllSessions(): void {
  localStorage.removeItem(STORAGE_KEY);
}
