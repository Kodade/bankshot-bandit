# Bankshot Bandit build plan

[Game design](../README.md) · [Milestones](https://github.com/Kodade/bankshot-bandit/milestones) · [Contributor guide](../AGENTS.md)

## First decision to test

At the Copper Spur, a brass post blocks your last shot. Bank the ivory cue ball off the long rail, catch a bandit token on its edge and send it into the corner pocket before you run out of shots.

Start with **first bank**. Play one Copper Spur table. Aim, bank off a rail, pocket a marked token, scratch and retry within a fixed shot budget. Use simple geometry until the central interaction is convincing. Collect a reproducible playtest before adding content.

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

`index.html` hosts the page. `src/main.ts` owns rendering. Keep rules in `src/game/` with no DOM dependency. Use `tests/` for repeatable input traces.

Matter.js handles contacts on a fixed tick. Canvas draws the same table coordinates at every size. Use tagged pocket sensors and settle scoring once per shot after all moving balls slow down.

Save versioned records locally. Verify empty, corrupt and older saves without overwriting recoverable data. Pause safely on lost focus. Use original assets and maintain [credits](../CREDITS.md).

## Acceptance

Run `scripts/accept.sh` in CI and locally. M0 checks project integrity. Expand coverage alongside each feature.

**M1 regression cases** — Test a grazing cushion, one bank into a target, a scratch, a missed shot and a reset while rolling. Reproduce a shot from initial positions and impulse.

**Playtest** — Drag and release with mouse or touch. Use arrows for aim, hold Space for power and release to shoot. Escape cancels an aim. Try a fresh start, pause and resume, failure and immediate retry. Record what felt controllable, what failed and the precise steps to reproduce it. Check frame pacing on real hardware before expanding visual effects.

Planned browser home — `bankshot.kodade.com`. Serve a static build and cache local assets for offline play. Release packaging, public deployment and DNS are separate decisions.
