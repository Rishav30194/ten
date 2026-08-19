/**
 * Every shape in the app. Nothing here has behaviour — these are the nouns, and
 * every other module imports from this file rather than redescribing them.
 */

export type PhaseKey = 'draft' | 'expand' | 'tighten' | 'final';

export interface Phase {
  key: PhaseKey;
  label: string;
  secs: number;
}

export interface Move {
  name: string;
  text: string;
}

/** The writing, one version per phase. */
export type Texts = Record<PhaseKey, string>;

/** Word count per phase, computed once when the session is banked. */
export type Counts = Record<PhaseKey, number>;

/** A finished session, as stored in `ten.sessions`. Never mutated after writing. */
export interface Session {
  id: string;
  /** ISO 8601, the moment the session began. */
  date: string;
  prompt: string;
  texts: Texts;
  counts: Counts;
}

/** A session in flight, as stored in `ten.active`. At most one exists. */
export interface ActiveSession {
  id: string;
  date: string;
  prompt: string;
  /** Index into PHASES, 0-3. */
  phase: number;
  /**
   * Absolute epoch milliseconds at which this phase ends — NOT a remaining count.
   * This is the invariant that makes reload-resume and background-tab drift correct:
   * the clock is always derived as `deadline - Date.now()`, never accumulated.
   */
  deadline: number;
  /** Index into MOVES, for the expand phase. Cycles. */
  moveIndex: number;
  texts: Texts;
}

export interface Settings {
  /** Reserved. No setting currently changes behaviour; theme follows the system. */
  version?: number;
}

export type View = 'start' | 'drill' | 'history' | 'session' | 'settings' | 'why';

/** The prompt chosen on the start screen, before the clock starts. */
export interface Pending {
  prompt: string;
  rerolls: number;
}

export interface AppState {
  view: View;
  /** History pagination, zero-based. */
  page: number;
  /** Which session the detail view is showing. */
  detailId: string | null;
  pending: Pending | null;
  active: ActiveSession | null;
  /** Summary line shown on the start screen right after finishing. */
  lastSaved: Counts | null;
  confirmWipe: boolean;
  /** Transient message on the settings screen, for example after an import. */
  notice: string;
}

/**
 * What a view is handed. Views never import the router directly — that would make
 * the dependency graph a cycle. They receive the two things they need to drive it.
 */
export interface Ctx {
  state: AppState;
  /** Change view and re-render. */
  go: (view: View) => void;
  /** Re-render the current view in place. */
  render: () => void;
  /** Start the drill with the pending prompt. */
  begin: () => void;
  /** Move to the next phase, or bank the session if this was the last one. */
  advance: () => void;
  /** Persist the in-flight session now. */
  save: () => void;
  /** Persist the in-flight session after a short idle, so typing isn't a write per key. */
  saveSoon: () => void;
}
