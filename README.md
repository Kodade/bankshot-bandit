![Bankshot Bandit at the Copper Spur. An ivory cue ball closes in on an outlaw eight ball.](assets/brand/repo-header.png)

# Bankshot Bandit

Clear wanted targets with bank shots and chain reactions across a frontier saloon circuit.

**Single-player** · TypeScript · Vite · Canvas 2D · Matter.js · [MIT](LICENSE)

> **Development status — M0**
> The starter scene and automated checks are ready. The features below describe upcoming milestones. There is no published build yet.

At the Copper Spur, a brass post blocks your direct shot. Bank the ivory cue ball off the long rail and send the marked eight into the corner pocket before you run out of shots.

[Design guide](DESIGN.md) · [Copper Spur table concept](assets/brand/first-bank.png) · [Social card](public/bankshot-bandit-social.png)

## How a session plays

1. Read the wanted poster for the target tokens and shot limit. Drag back from the cue ball to choose angle and power.
2. Pocket marked outlaws, earn a bonus for rail contacts and avoid scratching. Let the table settle before aiming again.
3. Send a barrel token into a cluster to scatter it. Line up trick shots and unlock specialty balls as you move between saloons.

## Feel and controls

Sun-faded posters, turquoise felt, brass rails and the click of ivory. Let a short chalk line preview the first bank. Keep the rest of the shot up to the player.

**Proposed controls** — Drag and release with mouse or touch. Use arrows for aim, hold Space for power and release to shoot. Escape cancels an aim.

## Run the scaffold

Use Node.js 24 LTS and npm. Open the local URL printed by Vite. From the repository root run

```sh
npm ci
npm run dev
# In another terminal
scripts/accept.sh
```

`npm test` runs Node tests, `npm run lint` checks types and `npm run build` writes static files to `dist/`. Use `npm run preview` to inspect that build.

## First playable build

Play one Copper Spur table. Aim, bank off a rail, pocket a marked token, scratch and retry within a fixed shot budget.

## Roadmap

- **M1** · First bank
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
