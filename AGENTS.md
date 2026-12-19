# Bankshot Bandit

Clear wanted targets with bank shots and chain reactions across a frontier saloon circuit. M1 through M3 are playable locally. Start with [the handoff](docs/HANDOFF.md) and verify the [milestone plan](docs/PLAN.md) against current issues and source.

## Local workflow

Use Node.js 24 LTS and npm. Open the local URL printed by Vite.

```sh
npm ci
npm run dev
# In another terminal
scripts/accept.sh
```

`npm test` runs Node tests, `npm run lint` checks types and `npm run build` writes static files to `dist/`. Use `npm run preview` to inspect that build.

## Architecture

Use the [design guide](DESIGN.md) for the Copper Spur, HUD and website. Draw the table and guide from the same collision geometry. The illustrated bank is a tuning reference.

`index.html` hosts the page. `src/main.ts` owns input and timing. `src/render.ts` draws the table. Keep rules in `src/game/` with no DOM dependency. Use `tests/` for repeatable input traces.

Matter.js handles contacts on a fixed tick. Canvas draws the same table coordinates at every size. Use tagged pocket sensors and settle scoring once per shot after all moving balls slow down.

## Review

- Test a grazing cushion, one bank into a target, a scratch, a missed shot and a reset while rolling. Reproduce a shot from initial positions and impulse.
- Extend `scripts/accept.sh` as behavior lands. Keep checks reproducible on a clean clone.
- Record actual devices, resolution, performance and playtest observations separately from automated results.
- Preserve single-player offline operation, local saves and MIT distribution. Keep runtime assets local and record their provenance.
- Work in this repository alone. Keep credentials, signing, hosting and releases out of gameplay changes.
