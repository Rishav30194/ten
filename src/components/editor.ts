import { raw } from '../lib/dom';

/**
 * Attributes every writing surface in the drill carries.
 *
 * These are not decoration. Phases 1 to 3 are structural work, and a red squiggle
 * under a word pulls attention to spelling at exactly the moment you are supposed to
 * be adding a clause. `spellcheck="false"` handles the browser; the three `data-gramm`
 * attributes are what Grammarly and similar extensions look for. Dropping any of them
 * re-introduces the correction loop the drill is built to avoid.
 */
export const EDITOR_ATTRS = raw(
  'spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" ' +
    'data-gramm="false" data-gramm_editor="false" data-enable-grammarly="false"',
);

/** Put the caret at the end, so a carried-forward draft is ready to extend, not replace. */
export function focusAtEnd(el: HTMLTextAreaElement): void {
  el.focus();
  el.setSelectionRange(el.value.length, el.value.length);
}
