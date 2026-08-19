import { registerSW } from 'virtual:pwa-register';

/**
 * Offline support, and a quiet prompt when a new version is waiting.
 *
 * The service worker is what makes the drill work on a plane, on the underground, or
 * with no signal — once loaded, the app needs no network at all.
 *
 * Updates are deliberately opt-in rather than automatic. An automatic swap can replace
 * the running app mid-phase, and the app is only ever open mid-phase. So a new version
 * waits, says so once in the corner, and installs when you choose.
 */
export function registerUpdatePrompt(): void {
  const update = registerSW({
    onNeedRefresh() {
      showToast('A new version is ready.', 'Reload', () => update(true));
    },
  });
}

function showToast(message: string, actionLabel: string, action: () => void): void {
  if (document.querySelector('.toast')) return;

  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');

  const text = document.createElement('span');
  text.textContent = message;

  const btn = document.createElement('button');
  btn.className = 'link';
  btn.textContent = actionLabel;
  btn.addEventListener('click', action);

  const dismiss = document.createElement('button');
  dismiss.className = 'link';
  dismiss.textContent = 'later';
  dismiss.addEventListener('click', () => el.remove());

  el.append(text, btn, dismiss);
  document.body.appendChild(el);
}
