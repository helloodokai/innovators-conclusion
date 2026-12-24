# Work outwards

An Odokai tool for finding product ideas. Say what you want to solve, then:

1. **Explore.** Grow ideas ring by ring: why it's still a problem, what if, where to start, how you'd know. Push Claude one way with a lens such as "Remove the step". Shortlist what you like.
2. **Compare.** Claude scores the shortlist on five tests, gives the case against each idea and searches the web for who already does it. Your scores win.
3. **Build.** The chosen idea becomes a bet with a target, a customer pitch and a build brief for Claude Code. Later, record what happened and start again from what you learned.

## Working on it

- `bun run check` runs the tests, types, lint and build. The result is in `dist/`.
- `src/domain/steps.ts` holds the rings, their lenses and what Claude is asked at each.
- `src/domain/ideas.ts` holds the five tests.
- `src/domain/prompts.ts` holds everything else Claude is asked.
- `src/adapters/outbound` talks to the Claude artifact page (saving, asking Claude, web search, downloads). Nothing else does.
