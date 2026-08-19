/**
 * The small amount of DOM plumbing the app needs.
 *
 * Views build HTML strings and hand them to `frame()`, then wire behaviour with
 * `on()`. That is the same approach as the single-file version, kept deliberately —
 * it is about sixty lines of machinery instead of a framework, and for five screens
 * that trade is worth it.
 *
 * The one real hazard of building HTML from strings is that your writing goes into
 * those strings. An unescaped `<` in a draft would be parsed as markup. `html` below
 * exists so escaping is the default rather than something to remember: it is a tagged
 * template that escapes every interpolated value automatically.
 */

const ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/** Escape a value for insertion into HTML. Prefer the `html` tag over calling this. */
export function esc(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c] ?? c);
}

/**
 * Marks a string as already-safe markup, so `html` will not escape it again.
 * Use only for markup this app generated — never for anything the user typed.
 */
export class SafeHTML {
  constructor(readonly value: string) {}
  toString(): string {
    return this.value;
  }
}

export function raw(markup: string): SafeHTML {
  return new SafeHTML(markup);
}

/**
 * Tagged template that escapes interpolations.
 *
 *   html`<p>${session.prompt}</p>`      // escaped, safe
 *   html`<div>${raw(chartMarkup)}</div>` // deliberately not escaped
 *
 * Arrays are joined, so a list of rows can be interpolated directly.
 */
export function html(strings: TemplateStringsArray, ...values: unknown[]): SafeHTML {
  let out = strings[0] ?? '';
  for (let i = 0; i < values.length; i++) {
    out += render(values[i]) + (strings[i + 1] ?? '');
  }
  return new SafeHTML(out);
}

function render(value: unknown): string {
  if (value instanceof SafeHTML) return value.value;
  if (Array.isArray(value)) return value.map(render).join('');
  if (value === null || value === undefined || value === false) return '';
  return esc(value);
}

/* ---------------- queries and events ---------------- */

export function byId<T extends HTMLElement = HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

/** Attach a handler if the element exists. Views render conditionally, so it often doesn't. */
export function on<K extends keyof HTMLElementEventMap>(
  id: string,
  event: K,
  handler: (ev: HTMLElementEventMap[K]) => void,
): void {
  byId(id)?.addEventListener(event, handler as EventListener);
}

export function onEach<K extends keyof HTMLElementEventMap>(
  selector: string,
  event: K,
  handler: (el: HTMLElement, ev: HTMLElementEventMap[K]) => void,
): void {
  document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
    el.addEventListener(event, (ev) => handler(el, ev as HTMLElementEventMap[K]));
  });
}

/* ---------------- layout ---------------- */

/**
 * Every screen is the same three-part shell: a thin top bar, the content, a thin
 * bottom bar. The bars hold the timer, counts, and controls at 0.75rem in the faintest
 * ink; the middle holds the writing at full size. That ratio is the design — whatever
 * you are writing is always the largest thing on screen.
 */
export function frame(
  root: HTMLElement,
  parts: { top: SafeHTML; main: SafeHTML; bottom: SafeHTML; wide?: boolean },
): void {
  const w = parts.wide ? 'wrap wrap-wide' : 'wrap';
  root.innerHTML = html`
    <header class="bar"><div class="${w}"><div class="bar-inner">${parts.top}</div></div></header>
    <main><div class="${w}">${parts.main}</div></main>
    <footer class="bar bottom"><div class="${w}"><div class="bar-inner">${parts.bottom}</div></div></footer>
  `.value;
}

export const spacer = raw('<span class="spacer"></span>');
