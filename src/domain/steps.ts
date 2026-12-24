export type Lens = { name: string; push: string };
export type Step = {
  name: string;
  ask: string;
  own: string;
  instruction: string;
  lenses: readonly Lens[];
};

export const STEPS: readonly Step[] = [
  { name: "The thing to solve", ask: "", own: "", instruction: "", lenses: [] },
  {
    name: "Why it's still a problem",
    ask: "Why is it still a problem?",
    own: "Add your own reason",
    instruction: `Give the real reasons this problem still exists. Go past the obvious one. Look for: a belief everyone holds that isn't a law of nature, someone who profits from it staying broken, a job done by hand between two systems, a cost that has recently collapsed but nobody noticed. "text" is the reason itself. "detail" says who feels it, when, and what it costs them.`,
    lenses: [
      {
        name: "Follow the money",
        push: "Only reasons where somebody earns more, or risks less, because this stays broken. Name who.",
      },
      {
        name: "Question the rules",
        push: "Only beliefs and rules people treat as fixed. Strip each back to what is physically or legally true, and say what is only habit.",
      },
      {
        name: "Watch a real day",
        push: "Only what you would see by standing next to one affected person for a day: the workaround, the spreadsheet, the phone call.",
      },
      {
        name: "What just got cheap",
        push: "Only reasons that were true five years ago and no longer need to be, because something became cheap, fast or possible.",
      },
    ],
  },
  {
    name: "What if",
    ask: "What if that weren't true?",
    own: "Add your own what if",
    instruction: `Give bold ways the world could work if this reason simply went away. Aim for ten times better, not ten percent. Each must take a different route: remove the step entirely, remove the specialist, sell the finished result instead of a tool, do it before anyone asks, or let the person affected own it. Discard your first obvious answer. "text" starts with "What if" dropped, so it reads as the ending of that question. "detail" says what software or AI does, and what disappears.`,
    lenses: [
      {
        name: "Remove the step",
        push: "The best part is no part. Every answer deletes a step, a form, a meeting or a role entirely. Never speed one up.",
      },
      {
        name: "A tenth of the cost",
        push: "Every answer must work at a tenth of today's price. Start from what it would cost if only the unavoidable parts were paid for.",
      },
      {
        name: "Do the opposite",
        push: "Take what everyone in this field does and turn it round. Each answer must sound wrong at first and hold up on a second look.",
      },
      {
        name: "Borrow from elsewhere",
        push: "Each answer takes something that already works in a distant field, such as aviation, games, logistics or kitchens. Name the field in the detail.",
      },
      {
        name: "Sell the result",
        push: "Nobody buys software here. Each answer sells the finished job, done and guaranteed, at a price for the outcome.",
      },
    ],
  },
  {
    name: "Where to start",
    ask: "Where would you start?",
    own: "Add your own starting point",
    instruction: `Give the smallest first versions one person could build in about two weeks that would already be useful. Each serves one named kind of person doing one frequent, painful job. No platforms, no dashboards, no generic chatbots. "text" names the thing to build. "detail" says who uses it first, what goes in, what comes out, and what is deliberately left out.`,
    lenses: [
      {
        name: "By hand first",
        push: "Each version is mostly a person doing the work behind a simple front, so demand is proved before the software is.",
      },
      {
        name: "Where they already work",
        push: "No new app to open. Each version lives inside the email, spreadsheet, chat or phone call people use for this now.",
      },
      {
        name: "Paid from day one",
        push: "Each version is something a customer would pay for in week one. Give the price and who signs it off.",
      },
    ],
  },
  {
    name: "How you'd know",
    ask: "How would you know it works?",
    own: "Add your own test",
    instruction: `Give quick tests that could prove this wrong before much is built, cheapest first. "text" is the test. "detail" gives today's number and how to measure it, the number that would prove it, how many days it takes, and the result that means stop.`,
    lenses: [
      {
        name: "Ask for money",
        push: "Every test asks a real person to pay, sign or hand something over. Kind words don't count.",
      },
      {
        name: "Find the deal-breaker",
        push: "Name the one assumption that sinks this if it is wrong. Every test goes straight at it.",
      },
    ],
  },
];

export const LAST_STEP = STEPS.length - 1;
/** Before this ring there are only reasons, not ideas worth shortlisting. */
export const FIRST_IDEA_STEP = 2;
