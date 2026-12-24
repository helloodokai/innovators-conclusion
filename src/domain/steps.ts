export type Step = {
  name: string;
  ask: string;
  own: string;
  instruction: string;
};

export const STEPS: readonly Step[] = [
  { name: "The thing to solve", ask: "", own: "", instruction: "" },
  {
    name: "Why it's still a problem",
    ask: "Why is it still a problem?",
    own: "Add your own reason",
    instruction: `Give the real reasons this problem still exists. Go past the obvious one. Look for: a belief everyone holds that isn't a law of nature, someone who profits from it staying broken, a job done by hand between two systems, a cost that has recently collapsed but nobody noticed. "text" is the reason itself. "detail" says who feels it, when, and what it costs them.`,
  },
  {
    name: "What if",
    ask: "What if that weren't true?",
    own: "Add your own what if",
    instruction: `Give bold ways the world could work if this reason simply went away. Aim for ten times better, not ten percent. Each must take a different route: remove the step entirely, remove the specialist, sell the finished result instead of a tool, do it before anyone asks, or let the person affected own it. Discard your first obvious answer. "text" starts with "What if" dropped, so it reads as the ending of that question. "detail" says what software or AI does, and what disappears.`,
  },
  {
    name: "Where to start",
    ask: "Where would you start?",
    own: "Add your own starting point",
    instruction: `Give the smallest first versions one person could build in about two weeks that would already be useful. Each serves one named kind of person doing one frequent, painful job. No platforms, no dashboards, no generic chatbots. "text" names the thing to build. "detail" says who uses it first, what goes in, what comes out, and what is deliberately left out.`,
  },
  {
    name: "How you'd know",
    ask: "How would you know it works?",
    own: "Add your own test",
    instruction: `Give quick tests that could prove this wrong before much is built, cheapest first. "text" is the test. "detail" gives today's number and how to measure it, the number that would prove it, how many days it takes, and the result that means stop.`,
  },
];

export const LAST_STEP = STEPS.length - 1;
