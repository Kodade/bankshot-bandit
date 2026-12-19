# Bankshot Bandit build plan

[Game design](../README.md) · [Milestones](https://github.com/Kodade/bankshot-bandit/milestones) · [Contributor guide](../AGENTS.md)

## Copper Spur

At the Copper Spur, a brass post blocks your last shot. Bank the ivory cue ball off the long rail, catch the marked eight squarely and send it into the corner pocket before you run out of shots.

M1 through M4 are playable locally. Record a reproducible playtest before adding content. Keep human feedback separate from automated results.

## Delivery order

| ID | Deliverable | Depends on | Done when |
| --- | --- | --- | --- |
| M0 | Scaffold and acceptance checks | — | Run scripts/accept.sh and open the starter preview from a clean checkout. |
| M1 | First bank | M0 | Play one Copper Spur table. Aim, bank off a rail, pocket a marked token, scratch and retry within a fixed shot budget. |
| M2 | Trick shots | M1 | Score rail bonuses and chained pockets once per shot. Add barrel reactions with a bounded chain and a readable preview. |
| M3 | Saloon circuit | M2 | Link three saloons with distinct obstacles and specialty balls. Save unlocked tables and best results locally. |
| M4 | Pocket edition | M3 | Check pointer, keyboard and touch parity, muted audio, reduced motion and offline replay after first load. |

Use one issue and PR per gameplay milestone. Parallelize independent work inside a milestone after agreeing on shared data and ownership. Update the checklist and README as features become playable.

## Implementation

TypeScript · Vite · Canvas 2D · Matter.js

`index.html` hosts the page. `src/main.ts` owns input and timing. `src/render.ts` draws the table. Keep rules in `src/game/` with no DOM dependency. Use `tests/` for repeatable input traces.

Matter.js handles contacts on a fixed tick. Canvas draws the same table coordinates at every size. Use tagged pocket sensors and settle scoring once per shot after all moving balls slow down.

Save versioned records locally. Verify empty, corrupt and older saves without overwriting recoverable data. Pause safely on lost focus. Use original assets and maintain [credits](../CREDITS.md).

## Acceptance

Run `scripts/accept.sh` in CI and locally. The gate checks types, physics traces, production output, local artwork, the Matter.js license and offline cache behavior.

### First bank verification

Start with the cue at (394, 490), the eight at (1210, 632.3) and the brass post at (840, 564). Positive angles point above the rightward horizontal. Full power sets Matter velocity to 14. The simulation runs at 120 Hz with no gravity, 0.95 restitution and 0.003 air friction. Below speed 10 it subtracts 0.036 speed per tick to shorten the roll to rest. The preview uses the same simulation and stops after at most 300 pixels of rebound plus the last tick.

| Full-power input | Expected trace |
| --- | --- |
| 42.086° · velocity (10.389955, −9.383434) | Top bank near (706.05, 210.805), eight, lower-right sensor, win |
| 40.636° | Top bank, eight, rail, miss |
| 36.086° · velocity (11.313874, −8.245985) | Upper middle scratch, cue returns, one shot spent |

[Regression tests](../tests/table.test.mjs) also cover the six sensors, grazing, jaw and post contact, guide interruption, follow-up aim, shot lockout, pause, retry, delayed settlement, simultaneous pockets, blocked return, loss and a last-shot win.

**Automated checks · 2026-12-19** — Chrome 159 on macOS ran the production build. A full-power 42.086° drag won in one shot with a mouse at 1280 × 800 and emulated touch at 320 × 568 and 667 × 375. Canceling a drag or returning to the origin spent no shots. Keyboard checks covered charge cancellation, blur pause, resume, retry during travel, two scratches and a third-shot win, three misses and replay.

To check mixed input at 1280 × 720, hold the pointer still on the cue, press Space, wait half a second and release the pointer. The page should stay put with all three shots available. Repeat with the arrow keys. Move the page with the wheel during a stationary drag and check that releasing still costs nothing.

The scratch return uses the first clear spot at x = 394 and y = 490, 426 or 554. A sweep of 841 eight-ball positions within 56 pixels of the start on each axis, spaced four pixels apart, left the cue clear every time. The first contact of each subsequent full-power shot at 0° matched its preview. M2 extends this search to additional clear spots at the head end when other balls or barrels block all three.

### Trick shots verification

Select **Trick shots** at the Copper Spur. The cue, post, pockets, three-shot budget and controls match First bank. Two wanted eights start at (1240, 705.6) and (1282, 291.8). The banded barrels at (1080, 600) and (1120, 380) have radius 38. Each reacts once to ball contact or another blast within 234 pixels, measured center to center. Both can fire in the same tick. Each surviving ball in range receives one outward velocity of 12 from the nearest barrel. Removed barrels stay gone until retry.

The guide runs a separate copy of the resting layout at the selected power. The chalk still stops after a short rebound. To highlight a possible blast, the simulation checks the cue’s next contact after that bank. Later ricochets and indirect hits by an eight can still set off barrels.

| Full-power input from 40.086° | Expected result |
| --- | --- |
| Up twice to 42.086° | Lower barrel then upper, both eights drop, 295 points |
| Down eight times to 32.086° | Upper barrel then lower, same 295 points |
| Down 15 times to 25.086°, then Up four times to 29.086° | One eight per shot, 125 + 145 = 270 |
| Down four times, scratch twice without changing aim, Up six times | Third-shot clear, 295 points |

To check a follow-up with an eight resting against the top cushion, start fresh and tap Down 77 times to 323.086°. Shoot at full power, wait for rest, then tap Up 11 times to 334.086° and shoot at full power again. On the second shot the eight touches the rail on tick 1. The guide marks the cue’s right bank at (1453.195, 476.528) on tick 40 and ends the chalk at (1185.565, 615.194) on tick 90. Both barrels light up in the preview and fire on tick 102. One eight drops on tick 145 for 145 points at rest.

At rest, each distinct pocketed eight pays 100. A scoring shot earns 25 per distinct approach cushion, 10 per fired barrel and 50 for dropping both eights. Only cue contacts approaching a cushion faster than 0.1 along its normal before the first eight or barrel count. Jaw contacts, simultaneous banks and target hits, later rebounds and misses earn no rail bonus.

**Automated checks · 2026-12-19** — Node 24 traces cover both barrel orders, simultaneous triggers and pockets, radius limits, repeated cushions, no points on misses, delayed credit, retry, pause, last-shot priority and blocked scratch returns. Chrome 159 on macOS played the production build with a mouse at 1280 × 800 and emulated touch at 320 × 568 and 667 × 375. Full-power 42.086° drags won First bank and scored 295 in Trick shots. Desktop keyboard checks included the 270-point two-shot clear, pause during travel and replay.

A separate simulation sweep started 360 fresh Trick shots racks at 40.086° plus each whole degree from 0 through 359. Each follow-up added 17° at full power until a win or loss. All 880 shots settled within 669 ticks, all 158 scratches returned clear and all 101 highlighted barrel sequences matched play. Chrome also showed the right bank and both blast circles on the 334.086° follow-up and awarded 145 points.

### Saloon circuit verification

Either Copper Spur win opens Silver Bell. Clearing Silver Bell opens Iron Horse. All four tables share the three-shot limit, cue position, rails, pocket sensors, input and settlement rules. Use **Next** after a win or choose an open table from the saloon screen. Replay keeps the current layout and restores its opening aim.

| Table | Obstacle and eight | Full-power trace |
| --- | --- | --- |
| Silver Bell | Round bumpers of radius 52 at (695, 505) and (945, 520). Half-mass eight at (1040, 569). | From 318.086° press Down three times. Bank near (745.36, 837.20) at 315.086° and sink the eight in the upper right for 125. |
| Iron Horse | Timber centered at (735, 582), 56 wide and 286 tall. Double-mass eight at (1300, 733). | From 40.086° press Up three times. Bank near (696.43, 210.80) at 43.086° and sink the eight in the lower right for 125. |

At 90% power the silver shot still clears and the iron shot stops short. The [circuit tests](../tests/circuit.test.mjs) compare the chalk and the actual first bank, rebound endpoint and direct obstacle contacts. The same mass and obstacle definitions apply on follow-up shots and in the guide.

Each new best uses a localStorage key named `bankshot-bandit:<challenge>:<score>:<used>`, for example `bankshot-bandit:Trick shots:295:1`. The set of possible scores and shot counts is finite. Simultaneous finishes with different results write separate keys, even when both tabs see stale data. The game compares all matching records, including existing `bankshot-bandit:<challenge>` saves, and leaves earlier records in place. Storage events refresh standings and open win receipts without moving focus or changing play.

A version 1 record contains exactly `version`, `score` and `used`. Only settled wins qualify. Higher points win, then fewer shots. A valid clear opens its table, the earlier stops and the next stop. This keeps later progress accessible if an earlier record is damaged. Unsupported versions, unexpected fields, invalid values and unreadable data stay untouched. Affected tables keep new results in memory until reload. The tests cover fresh starts, either unlock route, lost games, reload, concurrent writes in both orders including ties, version and format errors, blocked access and failed writes.

**Automated checks · 2026-12-19** — Node 24 passed 58 tests. Chrome 159 on macOS played the production build with keyboard at 1280 × 800, mouse at 1024 × 768 and emulated touch at 320 × 568 and 667 × 375. Each run cleared First bank, Silver Bell and Iron Horse in sequence, reloaded with the circuit open and cleared Trick shots for 295. Desktop checks also covered a subsequent 270-point finish retaining 295, focus on replay and return, blur pause, retry while rolling and a blocked localStorage getter with session progression.

In two same-origin Chrome tabs at 1024 × 768, both Trick shots finishes read empty storage before the 295-point one-shot result was written first and the 270-point two-shot result last. The second receipt kept its own 270 score and showed the 295 best, which survived reload. A First bank win enabled Silver Bell in the other tab without moving focus. Silver Bell and Iron Horse wins left the other tab’s active aim, shot count and score unchanged.

A separate sweep started 360 racks per new table, one per whole degree plus 0.086°, adding 17° per follow-up at full power. All 1,072 Silver Bell shots and 1,078 Iron Horse shots settled within 534 ticks. First cue contacts before a scratch matched the guide. The comparison skips contacts on the scratch tick because the guide stops before the sensor and the cue can already be back at its return spot.

### Pocket edition verification

Run `scripts/accept.sh` with Node 24, then `npm run preview`. Open the localhost URL in a fresh browser profile. Wait for the service worker to activate, clear First bank, close the browser and stop the server. Reopen the same URL offline in the same profile. Check the 125-point record and Silver Bell unlock, then replay. Reconnect and restart the server to check updates. Development mode skips registration.

The build hashes each runtime file and the worker source. Installation checks every response against its expected hash in a single cache operation. A missing file or mismatched response rejects the install. The new worker waits for existing tabs to close before removing older Bankshot Bandit shell caches. Records stay in localStorage.

**Automated checks · 2026-12-19** — Node 24 passed 62 gameplay, input and rendering tests plus five production worker checks. Chrome 159 on macOS ran the four reference clears with keyboard at 1280 × 800, mouse at 1024 × 768 and emulated touch with reduced motion at 320 × 568, 568 × 320 and 667 × 375. First bank scored 125 with sound enabled and with mute before and after audio initialization. Muting immediately after release set output gain to zero and prevented later tones. Switching reduced motion on between games removed the forward stroke and blast flash in the canvas trace. Both runs scored 295. The compact layout kept the footer in view at 568 × 320 and 720 × 510.

After closing the online tab, each run reopened and reloaded offline with the circuit open, then cleared and replayed Trick shots for 295. Keyboard checks included a 270-point finish retaining the 295 best, pause on blur, resume, retry during travel and blocked storage. A separate 960 × 700 run repeated First bank offline in a fresh Chrome process with the preview server stopped. The development server created no worker or cache.

An update test served HTML that differed from its expected hash. Chrome rejected the install and reloaded the previous version offline. A complete replacement waited for the old tab to close, then loaded offline and preserved an unrelated cache and local data.

Deleting the entire game cache while keeping the worker registered exposed a failed offline restart. An online visit now restores all 11 files. Deleting just an icon fetched only that icon. A modified script failed the integrity check and stayed out of the cache. After a clean retry, Chrome reopened with the server stopped and won First bank for 125.

At 768 × 1024, shoot First bank at 98.086° and full power. After the miss, pull horizontally to the left edge from the cue, then repeat from 27 pixels to its right. The original pulls reached 68% and 87%. Both now reach 100% with mouse and emulated touch. Returning to the start or canceling keeps both remaining shots.

Playwright WebKit 27.2 also cleared the circuit with keyboard and mouse, reopened offline with records and passed both update cases. At 1024 × 768, the first Iron Horse mouse drag rounded to 43.276° and missed. Dragging 170 pixels left and 159 down displayed 43.086° and won for 125.

**Still unverified** — Human play, physical touch hardware, audible quality, device frame timing, Safari and Firefox, and offline retention under real storage pressure.

**Playtest** — Drag and release with mouse or touch. Use arrows for aim, hold Space for power and release to shoot. Escape cancels an aim. Try a fresh start, pause and resume, failure and immediate retry. Record what felt controllable, what failed and the precise steps to reproduce it. Check frame pacing on real hardware before expanding visual effects.

Planned browser home — `bankshot.kodade.com`. Serve a static build and cache local assets for offline play. Release packaging, public deployment and DNS are separate decisions.
