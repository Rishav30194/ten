import { K_ACTIVE, K_SESSIONS, K_SETTINGS } from '../constants';
import type { ActiveSession, Counts, Session, Settings, Texts } from '../types';

/**
 * Every localStorage access in the app goes through this module.
 *
 * Two jobs. First, never let a storage failure kill the app: Safari private mode
 * throws on write, and a full quota throws on write. Both are swallowed — losing a
 * save is bad, losing the session in progress on screen is worse.
 *
 * Second, and this is what the single-file version could not do: anything read back
 * is validated before it is trusted. localStorage is untyped text that survived
 * across app versions and hand-editing. A TypeScript type alone proves nothing about
 * it, so each `parse*` function below checks the shape at runtime and rejects
 * anything malformed rather than letting `undefined` leak into the render.
 */

function read(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* quota exceeded, or private mode */
  }
}

function drop(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

/* ---------------- validation ---------------- */

const PHASE_KEYS = ['draft', 'expand', 'tighten', 'final'] as const;

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function parseTexts(v: unknown): Texts | null {
  if (!isObject(v)) return null;
  const out = {} as Texts;
  for (const k of PHASE_KEYS) {
    const t = v[k];
    // A missing phase is normal for a session that never reached it; treat it as empty.
    if (t !== undefined && typeof t !== 'string') return null;
    out[k] = typeof t === 'string' ? t : '';
  }
  return out;
}

function parseCounts(v: unknown): Counts | null {
  if (!isObject(v)) return null;
  const out = {} as Counts;
  for (const k of PHASE_KEYS) {
    const n = v[k];
    if (typeof n !== 'number' || !Number.isFinite(n) || n < 0) return null;
    out[k] = n;
  }
  return out;
}

function parseSession(v: unknown): Session | null {
  if (!isObject(v)) return null;
  if (typeof v.id !== 'string' || typeof v.date !== 'string' || typeof v.prompt !== 'string') {
    return null;
  }
  if (Number.isNaN(new Date(v.date).getTime())) return null;
  const texts = parseTexts(v.texts);
  const counts = parseCounts(v.counts);
  if (!texts || !counts) return null;
  return { id: v.id, date: v.date, prompt: v.prompt, texts, counts };
}

function parseActive(v: unknown): ActiveSession | null {
  if (!isObject(v)) return null;
  if (typeof v.id !== 'string' || typeof v.date !== 'string' || typeof v.prompt !== 'string') {
    return null;
  }
  if (typeof v.phase !== 'number' || !Number.isInteger(v.phase) || v.phase < 0) return null;
  if (v.phase > PHASE_KEYS.length - 1) return null;
  if (typeof v.deadline !== 'number' || !Number.isFinite(v.deadline)) return null;
  const texts = parseTexts(v.texts);
  if (!texts) return null;
  const moveIndex =
    typeof v.moveIndex === 'number' && Number.isInteger(v.moveIndex) && v.moveIndex >= 0
      ? v.moveIndex
      : 0;
  return {
    id: v.id,
    date: v.date,
    prompt: v.prompt,
    phase: v.phase,
    deadline: v.deadline,
    moveIndex,
    texts,
  };
}

/* ---------------- the API the rest of the app uses ---------------- */

/** Finished sessions, oldest first. Malformed records are dropped, not thrown on. */
export function loadSessions(): Session[] {
  const raw = read(K_SESSIONS);
  if (!Array.isArray(raw)) return [];
  const out: Session[] = [];
  for (const item of raw) {
    const s = parseSession(item);
    if (s) out.push(s);
  }
  return out;
}

export function saveSessions(sessions: Session[]): void {
  write(K_SESSIONS, sessions);
}

export function appendSession(session: Session): void {
  const all = loadSessions();
  all.push(session);
  saveSessions(all);
}

export function findSession(id: string | null): Session | null {
  if (!id) return null;
  return loadSessions().find((s) => s.id === id) ?? null;
}

/** The session in flight, or null if there isn't one or it was corrupt. */
export function loadActive(): ActiveSession | null {
  return parseActive(read(K_ACTIVE));
}

export function saveActive(active: ActiveSession): void {
  write(K_ACTIVE, active);
}

export function clearActive(): void {
  drop(K_ACTIVE);
}

export function loadSettings(): Settings {
  const raw = read(K_SETTINGS);
  return isObject(raw) ? (raw as Settings) : {};
}

export function saveSettings(settings: Settings): void {
  write(K_SETTINGS, settings);
}

/** Delete everything the app has stored. Called only behind a two-step confirm. */
export function wipeAll(): void {
  drop(K_SESSIONS);
  drop(K_ACTIVE);
  drop(K_SETTINGS);
}

/* ---------------- export and import ---------------- */

export interface ExportPayload {
  exported: string;
  sessions: Session[];
}

export function buildExport(): ExportPayload {
  return { exported: new Date().toISOString(), sessions: loadSessions() };
}

export interface ImportResult {
  ok: boolean;
  added: number;
  skipped: number;
  message: string;
}

/**
 * Merge an exported file back in. Sessions already present (matched by id) are left
 * alone, so importing the same file twice is safe and importing an older backup never
 * deletes newer work. Nothing is ever overwritten.
 */
export function importPayload(text: string): ImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, added: 0, skipped: 0, message: 'That file is not valid JSON.' };
  }

  const list = isObject(parsed) ? parsed.sessions : parsed;
  if (!Array.isArray(list)) {
    return { ok: false, added: 0, skipped: 0, message: 'No sessions found in that file.' };
  }

  const existing = loadSessions();
  const seen = new Set(existing.map((s) => s.id));
  let added = 0;
  let skipped = 0;

  for (const item of list) {
    const s = parseSession(item);
    if (!s || seen.has(s.id)) {
      skipped += 1;
      continue;
    }
    existing.push(s);
    seen.add(s.id);
    added += 1;
  }

  existing.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  saveSessions(existing);

  return {
    ok: true,
    added,
    skipped,
    message: `Imported ${added}. Skipped ${skipped} already present or unreadable.`,
  };
}
