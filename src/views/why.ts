import { frame, html, on, spacer } from '../lib/dom';
import type { Ctx } from '../types';

/**
 * What the drill is for.
 *
 * This screen exists because the drill is easy to *do* and easy to misread. Four
 * timers and a word count look like a productivity toy. They are not what the exercise
 * is; they are the enforcement mechanism for it. The same text lives in WHY.md.
 */
export function renderWhy(root: HTMLElement, ctx: Ctx): void {
  frame(root, {
    top: html`<span class="phase-name">Why this works</span>${spacer}
      <span class="note">read once, then forget it</span>`,
    main: html`
      <section class="block">
        <div class="prose">
          <p class="lede">
            The drill trains one thing: attaching structure to a claim. Not vocabulary, not style,
            not typing faster. The ability to say <strong>why</strong> something happened,
            <strong>what followed</strong> from it, and <strong>which</strong> specific thing you
            mean — in the sentence itself, while you are writing it.
          </p>
          <p>
            Most first drafts are a list of assertions. "The deploy was slow. We fixed it. Things
            are better now." Every sentence is true and none of them carry their reasons. You know
            the reasons. They just did not make it onto the page, because holding a claim and its
            justification in one sentence is a motor skill, and it is one most people never
            practise deliberately.
          </p>
          <p>
            Each phase attacks that from a different side. The timers are not there to make you
            hurry. They are there to stop you doing the phases in the wrong order.
          </p>
        </div>
      </section>

      <section class="block">
        <div class="prose">
          <h3>Draft &mdash; 3:00</h3>
          <p>
            Get a first version down. It will be a list of assertions, and that is correct. The
            three minutes are short on purpose: long enough to say the thing, too short to start
            editing it into existence. Nothing in this phase is graded, and the word count in the
            corner is the faintest text on the screen because it does not matter yet.
          </p>
          <p>
            The prompts are all about a real workday for a reason. You cannot explain a decision you
            actually made without reaching for causes and trade-offs. Invented topics let you write
            around the gap; a real one puts the material right there.
          </p>

          <h3>Expand &mdash; 4:00</h3>
          <p>
            This is the phase. Everything else is setup and cleanup.
          </p>
          <p>
            Your draft sits above the editor, greyed out and read-only, and you rewrite it longer.
            The six moves cycle one at a time: <em>Why</em>, <em>So what</em>, <em>Like what</em>,
            <em>Compared to what</em>, <em>Which one</em>, <em>And then</em>. Every one of them adds
            a <strong>structure</strong>, not a word — a because-clause, a consequence, a named
            example, a contrast, a which-clause, a next step.
          </p>
          <p>
            They are prompts, not a checklist. There is no completion state and no requirement to
            use all six. Three additions that land beat six forced ones.
          </p>
          <p>
            The target is <strong>1.6× the draft's word count</strong>, and it is longest phase
            because this is the hard one. If your writing can grow sixty percent purely by attaching
            causes, consequences, and specifics, then those things were missing — and you did not
            notice they were missing, which is the actual problem the drill is treating.
          </p>

          <h3>Tighten &mdash; 2:00</h3>
          <p>
            Now cut, and the rule is narrow: <strong>delete words, do not rewrite ideas</strong>.
            You are not allowed to rephrase your way out. Aim to lose about fifteen percent.
          </p>
          <p>
            This is what makes the expand phase honest. Padding cuts away to nothing; structure does
            not. A because-clause cannot be deleted without losing the reason. An adverb can. Two
            minutes of pure deletion sorts one from the other, and it sorts it faster than any
            amount of thinking about it would.
          </p>
          <p>
            If you fall below <strong>1.3× the draft</strong>, the bar tells you so. That is not a
            failure state and nothing turns red. It means most of what you added in phase 2 was
            scaffolding rather than structure — useful to know, and only knowable because you tried
            to cut it.
          </p>

          <h3>Read aloud &mdash; 1:00</h3>
          <p>
            The final text, large, with nothing else on screen. Say it out loud.
          </p>
          <p>
            Your eye reads what you meant. Your mouth reads what you wrote. A sentence you stumble
            over has a structural problem — usually a clause attached to the wrong noun, or three
            subordinate clauses stacked where two would do. You do not need to diagnose it. Stumbling
            is the diagnosis. Fix it or split it.
          </p>
          <p>
            This phase is also the reason the earlier ones ban spellcheck and grammar extensions. A
            red squiggle pulls your attention to a typo at exactly the moment you are supposed to be
            building a clause. Correction is a different job, and it comes last.
          </p>
        </div>
      </section>

      <section class="block">
        <div class="prose">
          <h3>The chart</h3>
          <p>
            One number is tracked over time: <strong>phase 2 divided by phase 1</strong>. It should
            climb for a few weeks and then flatten out somewhere around 1.7 to 1.8.
          </p>
          <p>
            It is measuring your ability to <em>see what is missing</em>. Early on you will struggle
            to reach 1.6× — not because you cannot write more, but because you cannot yet spot where
            a cause or a contrast belongs. As that gets easier the ratio rises.
          </p>
          <p>
            The plateau is the success state, not a stall. Past roughly 1.8× you are no longer
            adding structure, you are adding filler, and the tighten phase will take it straight back
            off. Two forces also end up pulling against each other: you get better at expanding,
            which pushes the ratio up, and your drafts start arriving with their reasons already
            attached, which pushes it down. A flat line means both of those are happening.
          </p>

          <h3>Why there is no streak</h3>
          <p>
            The app counts total sessions and nothing else. No streak, no calendar, no chain to
            break, no notification, no badge, no sound.
          </p>
          <p>
            A streak makes the goal <em>not missing a day</em> rather than <em>writing a better
            sentence</em>, and the day you break it, the app becomes something you avoid opening. Ten
            minutes is small enough that it does not need a mechanism to make you do it. Missing
            yesterday means nothing. Today is still ten minutes.
          </p>
        </div>
      </section>
    `,
    bottom: html`<button class="link" id="back">back</button>${spacer}`,
  });

  on('back', 'click', () => ctx.go('start'));
}
