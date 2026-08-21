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

/**
 * Which number the history chart and list are showing.
 *
 * `structures` is the default because it is the honest one: it counts the causes,
 * consequences, and contrasts you attached, and padding cannot raise it. `ratio` is
 * the volume measure, kept one click away.
 */
export type Series = 'structures' | 'ratio';

/** A sentence from an earlier session, shown beside today's after finishing. */
export interface Echo {
  /** ISO 8601, the date of the session it came from. */
  date: string;
  sentence: string;
}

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
  /** Which number history is plotting. Not persisted — it resets to the default. */
  series: Series;
  pending: Pending | null;
  active: ActiveSession | null;
  /** The session just finished, summarised on the start screen. */
  lastSaved: Session | null;
  /**
   * The old sentence shown beside the new one. Drawn once when the session is banked,
   * because a comparison that reshuffles on every render is not a comparison.
   */
  echo: Echo | null;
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
