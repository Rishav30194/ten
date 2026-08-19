import { TARGET_RATIO } from '../constants';
import { byId, html, raw, type SafeHTML } from '../lib/dom';
import { shortDate } from '../lib/format';
import { ratioOf } from '../lib/words';
import type { Session } from '../types';

/**
 * The only chart in the app: expansion ratio, phase 2 divided by phase 1, over time.
 *
 * It is the progress signal, and it is deliberately the only one. It should climb for
 * a while and then flatten around 1.7-1.8. A plateau is the goal, not a stall — see
 * WHY.md. There is no streak line, no target-hit count, and no colour coding.
 */

const CHART = { w: 720, h: 150, padL: 34, padR: 12, padT: 14, padB: 22 };

interface Plot {
  pts: Session[];
  values: number[];
  minV: number;
  maxV: number;
  x: (i: number) => number;
  y: (v: number) => number;
}

/** Sessions must arrive oldest-first. Returns null when there is nothing to say yet. */
function plot(ordered: Session[]): Plot | null {
  const pts = ordered.filter((s) => ratioOf(s) > 0);
  if (pts.length < 2) return null;

  const values = pts.map(ratioOf);
  // The scale always includes 1.0 and 2.0 so the 1.6 target line stays in frame and
  // the shape of the curve is comparable from week to week.
  const maxV = Math.max(2.0, Math.ceil(Math.max(...values) * 10) / 10);
  const minV = Math.min(1.0, Math.floor(Math.min(...values) * 10) / 10);
  const innerW = CHART.w - CHART.padL - CHART.padR;
  const innerH = CHART.h - CHART.padT - CHART.padB;

  return {
    pts,
    values,
    minV,
    maxV,
    x: (i) => CHART.padL + (i / (pts.length - 1)) * innerW,
    y: (v) => CHART.padT + innerH - ((v - minV) / (maxV - minV)) * innerH,
  };
}

export function chartHTML(ordered: Session[]): SafeHTML {
  const c = plot(ordered);
  if (!c) {
    return html`
      <h2 class="h">Expansion ratio</h2>
      <p class="body">Two sessions and this starts to mean something.</p>
    `;
  }

  const path = c.values
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${c.x(i).toFixed(1)} ${c.y(v).toFixed(1)}`)
    .join(' ');

  const dots = c.values
    .map(
      (v, i) =>
        `<circle class="dot" data-i="${i}" cx="${c.x(i).toFixed(1)}" cy="${c.y(v).toFixed(1)}" r="4"></circle>`,
    )
    .join('');

  const axis = [c.minV, TARGET_RATIO, c.maxV]
    .map((v) => {
      const yy = c.y(v).toFixed(1);
      const cls = v === TARGET_RATIO ? 'target' : 'grid';
      return (
        `<line class="${cls}" x1="${CHART.padL}" y1="${yy}" x2="${CHART.w - CHART.padR}" y2="${yy}"></line>` +
        `<text class="axis-label" x="0" y="${(parseFloat(yy) + 3.5).toFixed(1)}">${v.toFixed(1)}×</text>`
      );
    })
    .join('');

  const first = shortDate(c.pts[0]!.date);
  const last = shortDate(c.pts[c.pts.length - 1]!.date);

  return html`
    <h2 class="h">Expansion ratio &mdash; phase 2 &divide; phase 1</h2>
    <div class="chart-wrap" id="chartWrap">
      <div class="chart-scroll">
        <svg
          class="chart"
          id="chart"
          viewBox="0 0 ${CHART.w} ${CHART.h}"
          role="img"
          aria-label="Expansion ratio across ${c.pts.length} sessions, from ${first} to ${last}."
        >
          ${raw(axis)}
          <line class="crosshair" id="crosshair" x1="0" y1="${CHART.padT}" x2="0" y2="${CHART.h - CHART.padB}" style="display:none"></line>
          <path class="series" d="${path}"></path>
          ${raw(dots)}
        </svg>
      </div>
      <div class="tip" id="tip" style="display:none"></div>
    </div>
    <p class="note">
      ${first} &ndash; ${last}. Dotted line is 1.6&times;. Ratios are listed per session below.
    </p>
  `;
}

/**
 * Attach the hover readout. Uses pointer events rather than mouse events so a finger
 * on a phone gets the same tooltip a cursor does.
 */
export function wireChart(ordered: Session[]): void {
  const svg = byId<HTMLElement>('chart');
  const wrap = byId('chartWrap');
  const tip = byId('tip');
  const cross = byId('crosshair');
  if (!svg || !wrap || !tip || !cross) return;

  const c = plot(ordered);
  if (!c) return;

  const dots = Array.from(svg.querySelectorAll<SVGCircleElement>('.dot'));

  function hide(): void {
    tip!.style.display = 'none';
    cross!.style.display = 'none';
    dots.forEach((d) => d.classList.remove('on'));
  }

  function show(e: PointerEvent): void {
    const box = svg!.getBoundingClientRect();
    const vx = ((e.clientX - box.left) / box.width) * CHART.w;

    let best = 0;
    let bestD = Infinity;
    c!.values.forEach((_, i) => {
      const d = Math.abs(c!.x(i) - vx);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });

    const s = c!.pts[best]!;
    dots.forEach((d, i) => d.classList.toggle('on', i === best));
    cross!.setAttribute('x1', String(c!.x(best)));
    cross!.setAttribute('x2', String(c!.x(best)));
    cross!.style.display = '';

    tip!.innerHTML = html`<strong>${ratioOf(s).toFixed(2)}×</strong>
      <span class="tip-date">${shortDate(s.date)}</span>`.value;
    tip!.style.display = '';
    tip!.style.left = `${box.left - wrap!.getBoundingClientRect().left + (c!.x(best) / CHART.w) * box.width}px`;
    tip!.style.top = `${(c!.y(c!.values[best]!) / CHART.h) * box.height}px`;
  }

  svg.addEventListener('pointermove', show);
  svg.addEventListener('pointerleave', hide);
  svg.addEventListener('pointercancel', hide);
}
