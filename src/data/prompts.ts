/**
 * Prompts about a real workday. Drawn at random, avoiding anything used in the last
 * 14 days (see lib/promptPicker.ts).
 *
 * Editing this list is a data edit, not a code edit. The rule: a prompt must be
 * answerable from something that actually happened, not invented. You cannot explain a
 * real decision without reaching for causes and consequences, which is exactly what
 * phase 2 is going to ask you for.
 *
 * Three groups, and the split matters more than the count.
 *
 * **Explain** — exposition, the mode the drill started with.
 *
 * **Propose, disagree, report, ask, decline** — the other things writing at work has to
 * do. A drill made only of explanations trains one genre, and the modes left out are
 * the ones that go worst untrained: nobody is bad at describing a system and good at
 * saying no.
 *
 * **Write the real thing** — the message, update, or pull request description you
 * actually owe someone today. These are the transfer step. Ten minutes a day in a
 * sandbox tends to stay in the sandbox; on these days the output is text you send.
 */
export const PROMPTS: readonly string[] = [
  "Explain a bug you hit this week and what actually caused it.",
  "Explain a design decision you made and what you gave up for it.",
  "Explain why you chose one library or approach over another.",
  "Explain something in your codebase you'd change if you had two free days.",
  "Explain a thing a teammate did that made your work easier.",
  "Explain what your current project does, to someone outside your team.",
  "Explain something you learned this week that surprised you.",
  "Explain a trade-off you're currently unsure about.",
  "Explain the last piece of code you deleted and why it could go.",
  "Explain how a request travels through your service, end to end.",
  "Explain a piece of your system that only you understand, and why that happened.",
  "Explain the last production incident you touched and what you changed afterwards.",
  "Explain a test you wrote that caught something real.",
  "Explain why a build or deploy in your project is slower than it should be.",
  "Explain a piece of legacy code you're afraid to touch, and what makes it frightening.",
  "Explain a decision your team made before you joined that you now understand.",
  "Explain what you would tell a new joiner in their first week on your project.",
  "Explain a dependency you'd remove if you could, and what would replace it.",
  "Explain the last code review comment you disagreed with.",
  "Explain a metric or log line you added, and what question it answers.",
  "Explain how your service behaves when its database gets slow.",
  "Explain something you did this week that you couldn't have done a year ago.",
  "Explain a workaround in your codebase and the real fix it stands in for.",
  "Explain a meeting this week and what was actually decided.",
  "Explain a task that took longer than you estimated, and where the time went.",
  "Explain a piece of your architecture to someone who asks why it isn't one service.",
  "Explain a config value in your project and what happens if it's wrong.",
  "Explain the last thing you had to look up twice.",
  "Explain how you'd know your service was down before a user told you.",
  "Explain a feature you shipped and who it was actually for.",
  "Explain what your service does when a downstream call times out.",
  "Explain a naming choice in your code that you'd defend.",
  "Explain the gap between how your system is documented and how it actually behaves.",
  "Explain a data model in your project and one thing it can't represent.",
  "Explain a manual step in your team's process that still isn't automated, and why.",
  "Explain a question you asked this week and what the answer changed.",
  "Explain the riskiest change you made this month.",
  "Explain a tool you use daily and what you'd lose without it.",
  "Explain something you're currently blocked on, and what would unblock it.",
  "Explain a piece of feedback you got and what you did with it.",
  "Explain a performance problem you fixed and how you found it.",
  "Explain why one of your team's alerts fires too often.",

  // Other modes. Same material, a different job for the sentence to do.
  'Propose a change to how your team works, to the person who can approve it.',
  'Propose the work you think should come next, and why it beats the alternative.',
  'Make the case for spending a week on something nobody has asked for.',
  'Disagree with a decision your team made, in a way the person who made it could read.',
  'Argue against something you believe, as well as you can.',
  'Push back on a deadline without using the word unrealistic.',
  'Report a decision you made this week to someone who was not in the room.',
  'Write the paragraph you would put at the top of a design doc nobody has time to read.',
  'Ask for something you need, from someone with no reason to give it to you.',
  'Ask the question you have been avoiding because it makes you look junior.',
  'Warn someone about a risk they have not noticed, without overstating it.',
  'Say no to a request, and give the reason rather than the excuse.',
  'Teach one thing you know well to someone who will use it tomorrow.',

  // The real thing. On these days the drill produces text you actually send.
  'Write the message you owe someone today. Draft it here, send it after.',
  'Write the update your team is waiting on — the real one, for the real thread.',
  'Write the description for a pull request you have open right now.',
  'Write the comment you keep meaning to leave in the code you touched today.',
  'Write the reply you have been putting off, and say the actual thing.',
  'Write the summary of today you would send if someone asked for it at six.',
];
