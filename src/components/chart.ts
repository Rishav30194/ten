import { TARGET_RATIO } from '../constants';
import { byId, html, raw, type SafeHTML } from '../lib/dom';
import { shortDate } from '../lib/format';
import { ratioOf, structuresAdded } from '../lib/words';
import type { Series, Session } from '../types';

/**
 * The one chart in the app, showing one of two numbers over time.
 *
 * **Structures added** — connective markers in phase 2 minus phase 1. This is the
 * default and the honest signal: it counts the causes, consequences, and contrasts you
 * attached, and no amount of padding raises it.
 *
 * **Expansion ratio** — phase 2 divided by phase 1. Volume. It should climb for a while
 * and then flatten around 1.7-1.8; a plateau is the goal, not a stall. It stays
 * available because the plateau itself is worth watching, but it is one click away
 * rather than the first thing you see.
 *
 * Two series, one at a time, on one set of axes. No streak line, no target-hit count,
 * no colour coding.
 */

const CHART = { w: 720, h: 150, padL: 34, padR: 12, padT: 14, padB: 22 };

interface Scale {
  minV: number;
  maxV: number;
}

interface SeriesSpec {
  /** The label on the switch under the chart. */
  name: string;
  heading: SafeHTML;
  /** A session with nothing to say on this series is left out entirely. */
  include: (s: Session) => boolean;
  value: (s: Session) => number;
  scale: (values: number[]) => Scale;
  /** The figure in the tooltip and at the end of each history row. */
  format: (v: number) => string;
  /** The shorter form used on the y-axis. */
  axis: (v: number) => string;
  /** Dotted reference line, when the series has one to draw. */
  target?: number;
  caption: SafeHTML;
}

export const SERIES: Record<Series, SeriesSpec> = {
  structures: {
    name: 'structures added',
    heading: html`Structures added &mdash; phase 2 &minus; phase 1`,
    include: (s) => s.counts.draft > 0,
    value: structuresAdded,
    // Always show 0 to 6, so a flat week looks flat instead of being magnified into a
    // mountain range by an auto-fitted axis.
    scale: (values) => ({
      minV: Math.min(0, Math.floor(Math.min(...values))),
      maxV: Math.max(6, Math.ceil(Math.max(...values))),
    }),
    format: (v) => `${v >= 0 ? '+' : ''}${v}`,
    axis: (v) => `${v >= 0 ? '+' : ''}${v}`,
    caption: html`Causes, consequences, specifics, contrasts, relative clauses, and sequence
    markers you added in phase 2.`,
  },

  ratio: {
    name: 'expansion ratio',
    heading: html`Expansion ratio &mdash; phase 2 &divide; phase 1`,
    include: (s) => ratioOf(s) > 0,
    value: ratioOf,
    // The scale always includes 1.0 and 2.0 so the 1.6 target line stays in frame and
    // the shape of the curve is comparable from week to week.
    scale: (values) => ({
      minV: Math.min(1.0, Math.floor(Math.min(...values) * 10) / 10),
      maxV: Math.max(2.0, Math.ceil(Math.max(...values) * 10) / 10),
    }),
    format: (v) => `${v.toFixed(2)}×`,
    axis: (v) => `${v.toFixed(1)}×`,
    target: TARGET_RATIO,
    caption: html`Dotted line is ${TARGET_RATIO}&times;. Words, not structure &mdash; padding
    raises this one.`,
  },
};

interface Plot {
  pts: Session[];
  values: number[];
  minV: number;
  maxV: number;
  x: (i: number) => number;
  y: (v: number) => number;
}

/** Sessions must arrive oldest-first. Returns null when there is nothing to say yet. */
function plot(ordered: Session[], series: Series): Plot | null {
  const spec = SERIES[series];
  const pts = ordered.filter(spec.include);
  if (pts.length < 2) return null;

  const values = pts.map(spec.value);
  const { minV, maxV } = spec.scale(values);
  // The anchors in every scale keep these apart, but a flat axis would divide by zero.
  const span = maxV - minV || 1;
  const innerW = CHART.w - CHART.padL - CHART.padR;
  const innerH = CHART.h - CHART.padT - CHART.padB;

  return {
    pts,
    values,
    minV,
    maxV,
    x: (i) => CHART.padL + (i / (pts.length - 1)) * innerW,
    y: (v) => CHART.padT + innerH - ((v - minV) / span) * innerH,
  };
}

export function chartHTML(ordered: Session[], series: Series): SafeHTML {
  const spec = SERIES[series];
  const c = plot(ordered, series);
  if (!c) {
    return html`
      <h2 class="h">${spec.heading}</h2>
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

  const lines = spec.target === undefined ? [c.minV, c.maxV] : [c.minV, spec.target, c.maxV];
  const axis = lines
    .map((v) => {
      const yy = c.y(v).toFixed(1);
      const cls = v === spec.target ? 'target' : 'grid';
      return (
        `<line class="${cls}" x1="${CHART.padL}" y1="${yy}" x2="${CHART.w - CHART.padR}" y2="${yy}"></line>` +
        `<text class="axis-label" x="0" y="${(parseFloat(yy) + 3.5).toFixed(1)}">${spec.axis(v)}</text>`
      );
    })
    .join('');

  const first = shortDate(c.pts[0]!.date);
  const last = shortDate(c.pts[c.pts.length - 1]!.date);

  return html`
    <h2 class="h">${spec.heading}</h2>
    <div class="chart-wrap" id="chartWrap">
      <div class="chart-scroll">
        <svg
          class="chart"
          id="chart"
          viewBox="0 0 ${CHART.w} ${CHART.h}"
          role="img"
          aria-label="${spec.heading} across ${c.pts.length} sessions, from ${first} to ${last}."
        >
          ${raw(axis)}
          <line class="crosshair" id="crosshair" x1="0" y1="${CHART.padT}" x2="0" y2="${CHART.h - CHART.padB}" style="display:none"></line>
          <path class="series" d="${path}"></path>
          ${raw(dots)}
        </svg>
      </div>
      <div class="tip" id="tip" style="display:none"></div>
    </div>
    <p class="note">${first} &ndash; ${last}. ${spec.caption}</p>
  `;
}

/**
 * Attach the hover readout. Uses pointer events rather than mouse events so a finger
 * on a phone gets the same tooltip a cursor does.
 */
export function wireChart(ordered: Session[], series: Series): void {
  const svg = byId<HTMLElement>('chart');
  const wrap = byId('chartWrap');
  const tip = byId('tip');
  const cross = byId('crosshair');
  if (!svg || !wrap || !tip || !cross) return;

  const c = plot(ordered, series);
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

    tip!.innerHTML = html`<strong>${SERIES[series].format(SERIES[series].value(s))}</strong>
      <span class="tip-date">${shortDate(s.date)}</span>`.value;
    tip!.style.display = '';
    tip!.style.left = `${box.left - wrap!.getBoundingClientRect().left + (c!.x(best) / CHART.w) * box.width}px`;
    tip!.style.top = `${(c!.y(c!.values[best]!) / CHART.h) * box.height}px`;
  }

  svg.addEventListener('pointermove', show);
  svg.addEventListener('pointerleave', hide);
  svg.addEventListener('pointercancel', hide);
}
