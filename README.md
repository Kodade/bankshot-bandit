![Bankshot Bandit at the Copper Spur. An ivory cue ball closes in on an outlaw eight ball.](assets/brand/repo-header.png)

# Bankshot Bandit

One wanted eight. Three shots. Bank around the brass post at the Copper Spur.

**Single-player** · TypeScript · Vite · Canvas 2D · Matter.js · [MIT](LICENSE)

**M1 · First bank** is playable locally. There is no published build yet.

[Design guide](DESIGN.md) · [Copper Spur table concept](assets/brand/first-bank.png) · [Social card](public/bankshot-bandit-social.png)

## Play the Copper Spur

Pocket the marked eight in three shots or fewer. The chalk line previews the cue’s first contact and a short rebound. Watch for the jaws beside the middle pocket.

- **Mouse or touch** — Drag back from the ivory ball, opposite your shot. Pull farther for more power. Release to shoot or return to the starting point to cancel.
- **Keyboard** — With the table focused, press Up or Left to turn counterclockwise, Down or Right to turn clockwise. Each step is 1°. Hold Shift for 0.1°. Hold Space to charge, then release to shoot.
- **Escape** cancels a drag or charge. The pause button and lost focus freeze play. Choose Resume to continue. Retry restores the opening table even mid-shot.

Each release with power costs one shot. Wait for both balls to stop. After a scratch, the cue tries its starting spot first, then just above it, then just below it. Pocketing the eight wins even on the last shot or a simultaneous scratch.

## Run locally

Use Node.js 24 LTS and npm. Open the local URL printed by Vite. From the repository root run

```sh
npm ci
npm run dev
# In another terminal
scripts/accept.sh
```

`npm test` runs Node tests, `npm run lint` checks types and `npm run build` writes static files to `dist/`. Use `npm run preview` to inspect that build.

## Repeat the opening shot

Choose **Play the Copper Spur** or **Retry**. From 40.086°, tap Up twice to reach 42.086°. Hold Space until the meter reads 100% (about one second) and release. The cue banks off the top rail left of center and sends the eight into the lower right.

For a scratch, start fresh and press Down four times to reach 36.086°. Shoot at 100%. Repeat without turning, then press Up six times and shoot at 100% to win with zero shots left. See the [test record](docs/PLAN.md#first-bank-verification) for the exact inputs and verification gaps.

## Roadmap

- **M1** · First bank (playable)
- **M2** · Trick shots
- **M3** · Saloon circuit
- **M4** · Pocket edition

See the [build plan](docs/PLAN.md) for dependencies, the [issue tracker](https://github.com/Kodade/bankshot-bandit/issues) for active work and the [orchestrator handoff](docs/HANDOFF.md) to start development.

## Technical direction

Matter.js handles contacts on a fixed tick. Canvas draws the same table coordinates at every size. Use tagged pocket sensors and settle scoring once per shot after all moving balls slow down.

Planned browser home — `bankshot.kodade.com`. Serve a static build and cache local assets for offline play. Keep saves and records on the player's device. No sign-in, multiplayer, telemetry or game server. Bundle runtime resources locally.

## Contributing and license

Read [AGENTS.md](AGENTS.md) for the project layout and checks. Include a repeatable test and describe the playtest in each gameplay PR.

Original project code and assets use the [MIT license](LICENSE). Use original designs, sounds and names. Document imported material, sources and redistribution terms in [credits](CREDITS.md).
