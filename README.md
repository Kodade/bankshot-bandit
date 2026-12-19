![Bankshot Bandit at the Copper Spur. An ivory cue ball closes in on an outlaw eight ball.](assets/brand/repo-header.png)

# Bankshot Bandit

Three saloons, three shots per table. Bank around the brass post, set off barrels and learn how the silver and iron eights roll.

**Single-player** · TypeScript · Vite · Canvas 2D · Matter.js · [MIT](LICENSE)

The **Pocket edition** is playable locally, including offline replay from a production build. There is no published build yet.

[Design guide](DESIGN.md) · [Copper Spur table concept](assets/brand/first-bank.png) · [Social card](public/bankshot-bandit-social.png)

## Play the Copper Spur

Choose **Play the Copper Spur** for First bank or **Trick shots** for two wanted eights. Clear every marked ball in three shots or fewer. The chalk line previews the cue’s first contact and a short rebound. Watch for the jaws beside the middle pocket.

- **Mouse or touch** — Drag back from the ivory ball, opposite your shot. Pull farther for more power. If the edge of the screen limits your pull, reaching it gives full power. Release to shoot or return to the starting point to cancel.
- **Keyboard** — With the table focused, press Up or Left to turn counterclockwise, Down or Right to turn clockwise. Each step is 1°. Hold Shift for 0.1°. Hold Space to charge, then release to shoot.
- **Escape** cancels a drag or charge. The pause button and lost focus freeze play. Choose Resume to continue. Retry restores the opening table even mid-shot.
- **Sound** — Use the speaker button to mute or unmute. Contact messages stay visible. Mute lasts until you reload.
- **Reduced motion** — Turn on your device’s reduced motion setting to skip the forward cue stroke, barrel flash and button movement. The chalk guide, ball travel and scoring stay the same.

Each release with power costs one shot. Wait for all balls to stop. After a scratch, the cue tries its starting spot, then the spots above and below it, searching farther if blocked. Pocketing the last eight wins even on the last shot or a simultaneous scratch.

## Trick shots and scoring

Hit either banded barrel with a ball to set off both. Each barrel fires once. Balls inside the dashed gold circles fly away from the nearest blast. The guide checks for a direct barrel hit or one after a single bank. It assumes full power until you start pulling or charging.

Each eight pays 100 points. On a shot that pockets at least one eight, add 25 per distinct cushion the cue banks off before it hits an eight or barrel, plus 10 per barrel fired. Jaws and the brass post pay nothing. Sink both eights in one shot for 50 extra. The score updates when the table settles. Retry resets the current challenge. Choose **Back to saloon** from pause or results to switch challenges.

## Saloon circuit

Win **First bank** or **Trick shots** to open **Silver Bell**. Choose **Next** after a win or **Back to saloon** to see the open tables and best results. Win Silver Bell to open **Iron Horse**. Each table starts with three fresh shots.

- **Silver Bell** — The silver eight weighs half as much as the cue. Bank below the twin bumpers. From 318.086°, tap Down three times to 315.086° and shoot at 100% to pocket it in the upper right for 125.
- **Iron Horse** — The red-striped eight weighs twice as much as the cue. Bank above the timber. From 40.086°, tap Up three times to 43.086° and shoot at 100% to pocket it in the lower right for 125.

The browser saves each table’s highest winning score locally, breaking ties in favor of fewer shots. Other tabs on the same origin update their records and unlocks as you play. Retry starts a new game and keeps your best. A **session only** notice means that table’s new results may disappear on reload because storage is unavailable or the saved record could not be safely updated.

## Run locally

Use Node.js 24 LTS and npm. Open the local URL printed by Vite. From the repository root run

```sh
npm ci
npm run dev
# In another terminal
scripts/accept.sh
```

`npm test` runs Node tests, `npm run lint` checks types and `npm run build` writes static files to `dist/`. Use `npm run preview` to inspect that build.

## Play offline

Run `npm run build` and `npm run preview`. Open the printed localhost URL online and let the service worker finish installing. Close the tab, disconnect and reopen the same URL, including the port. You can replay all unlocked tables and keep earning local records. A new visit starts at the saloon. Shots in progress do not carry over.

Offline play needs localhost or HTTPS and a browser that allows service workers and cache storage. If the browser clears the cache, revisit online and give the game time to download the missing files. Updates wait for open game tabs to close. The development server skips installation.

## Repeat the opening shot

Choose **Play the Copper Spur** or **Retry**. From 40.086°, tap Up twice to reach 42.086°. Hold Space until the meter reads 100% (about one second) and release. The cue banks off the top rail left of center and sends the eight into the lower right.

For a scratch, start fresh and press Down four times to reach 36.086°. Shoot at 100%. Repeat without turning, then press Up six times and shoot at 100% to win with zero shots left. See the [test record](docs/PLAN.md#first-bank-verification) for the exact inputs and verification gaps.

## Repeat Trick shots

Choose **Trick shots**. Tap Up twice for 42.086° and charge to 100%. Both blast circles should appear. Release to bank into the lower barrel and pocket both eights for **295 points**.

For a two-shot clear, retry and tap Down 15 times for 25.086°. Shoot at full power to collect 125 points. Once the table settles, tap Up four times to reach 29.086° and shoot at full power again. The second eight brings the total to **270** without a chain bonus.

## Roadmap

- **M1** · First bank (playable)
- **M2** · Trick shots (playable)
- **M3** · Saloon circuit (playable)
- **M4** · Pocket edition (playable)

See the [build plan](docs/PLAN.md) for dependencies, the [issue tracker](https://github.com/Kodade/bankshot-bandit/issues) for active work and the [orchestrator handoff](docs/HANDOFF.md) to start development.

## Technical direction

Matter.js handles contacts on a fixed tick. Canvas draws the same table coordinates at every size. Use tagged pocket sensors and settle scoring once per shot after all moving balls slow down.

Planned browser home — `bankshot.kodade.com`. Serve a static build and cache local assets for offline play. Keep saves and records on the player's device. No sign-in, multiplayer, telemetry or game server. Bundle runtime resources locally.

## Contributing and license

Read [AGENTS.md](AGENTS.md) for the project layout and checks. Include a repeatable test and describe the playtest in each gameplay PR.

Original project code and assets use the [MIT license](LICENSE). Use original designs, sounds and names. Document imported material, sources and redistribution terms in [credits](CREDITS.md).
