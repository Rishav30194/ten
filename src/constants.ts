/** localStorage keys. Unchanged from the single-file version, so exported data matches. */
export const K_SESSIONS = 'ten.sessions';
export const K_ACTIVE = 'ten.active';
export const K_SETTINGS = 'ten.settings';

/** Phase 2 goal: end at 1.6x the draft's word count. */
export const TARGET_RATIO = 1.6;

/** Phase 3 floor: cutting below 1.3x the draft means the expansion was padding. */
export const FLOOR_RATIO = 1.3;

/** History page size. Deliberately paginated — no infinite scroll anywhere. */
export const PAGE_SIZE = 20;

/** Prompt swaps allowed per session, so prompt-shopping cannot eat the clock. */
export const REROLL_LIMIT = 2;

/** A session whose last deadline passed more than this long ago is banked, not resumed. */
export const STALE_MS = 10 * 60 * 1000;

/** Do not repeat a prompt used within this window. */
export const PROMPT_COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000;

/** The sentence shown beside today's comes from a session at least this old, when one exists. */
export const ECHO_MIN_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/** Debounce on writing the in-flight session to localStorage. */
export const SAVE_DEBOUNCE_MS = 400;

/** Clock tick. Fast enough that the seconds never look stuck, cheap enough to ignore. */
export const TICK_MS = 250;
