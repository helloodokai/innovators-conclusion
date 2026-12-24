# Work outwards

Start with one sentence, the thing you want to solve, and grow it ring by ring: why it's still a problem, what if, where to start, how you'd know. The path you choose becomes a build brief.

- `bun run check` runs the tests, types, lint and build. The result is in `dist/`.
- `src/domain/steps.ts` holds the rings and what Claude is asked at each one.
- `src/domain/layout.ts` places the circles. Phones get a two-column layout.
- `src/adapters/outbound` talks to the Claude artifact page (saving, asking Claude, downloads). Nothing else does.
