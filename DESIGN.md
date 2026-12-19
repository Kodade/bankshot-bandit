# Bankshot Bandit

![The Bandit at the Copper Spur, an eight ball with a star on his hat and a red bandana.](assets/brand/repo-header.png)

Paint the saloon like an old pool hall sign. On the table, let the player see the shot. A bright cue ball, a brass star and a few inches of chalk line should be enough to plan a bank.

## The first bank

![At the Copper Spur the player is aiming for the top cushion to get around a brass post.](assets/brand/first-bank.png)

The illustration shows a proposed M1 shot. M0 displays a simpler static diagram and tests one real cushion bounce. Use the illustration for layout and sight lines. Draw the playable table from the physics state.

**The decision.** The eight ball is worth one bounty. A brass post blocks the direct line. Send the cue ball above the post, bank left of the side pocket and catch the eight squarely on the way down. A miss costs a shot. Clear the table before the three ivory pips run out.

### Geometry for the illustrated shot

Use a 1600 × 1000 reference frame with the origin at the upper left. These are example art coordinates. Convert pointer input, bodies and chalk marks through one shared table transform.

| Feature | Reference coordinates |
| --- | --- |
| Cushion faces | Left 120, right 1480, top 184, bottom 864 |
| Cue ball | Center (394, 490), radius 27 |
| Brass post | Center (840, 564), radius 37 |
| First bank | Aim toward (702.9, 211), one radius below the rail |
| Marked eight | Center (1210, 632.3), radius 27 |
| Destination | Lower right pocket at (1480, 864) |

The guide follows the cue center to its first contact, then shows a short outgoing segment. Stop at a jaw, ball or post if it interrupts the path. Use the actual collision shapes, spin settings and energy loss when tuning the playable preview.

**M1 tuning reference.** A separate Matter.js 0.20 probe aimed 42.086° above horizontal to the right at a starting speed of 14 in Matter velocity units. With gravity off, 120 Hz updates, ball restitution 0.95, friction 0, air friction 0.003 and a maximum of 64 sides per ball, the cue hit the top rail and then the eight. The eight passed within 13 reference pixels of the pocket center. A mirror-angle shot at 40.636° missed by about 147 pixels. This check used a single cushion and a post. Retest with the full pocket jaws and sensors before setting a challenge around it. The illustrated power percentage is an example.

### What belongs on the cloth

- **Cue ball** — Warm ivory, small white reflection at ten o’clock, short shadow to lower right. Pull the cue straight back along the aim axis. Hide it while the balls roll.
- **Wanted token** — Black eight ball with a cream roundel. A dashed gold ring and separate star show the bounty. Keep both outside the collision radius and clear of the aiming line.
- **Table** — Overhead 2∶1 bed, six dark pockets, hardwood rail, brass lip and ivory diamonds. Keep rail diamonds outside the cushion. A faint head string and two spots are enough on the cloth.
- **Obstacles** — Brass posts have a raised rim and a visible foot. Use banded wooden barrels for M2. Make the difference between a fixed post and a reactive barrel obvious in grayscale.
- **Chalk** — Use a dashed ivory line about 3.5 reference pixels wide with a hollow ghost at the first bank. End it well before the target. Do not draw a guaranteed route to the pocket.

## Saloon circuit

Keep both Copper Spur starts in the painting. Show the three stops in order below it, with each record or the win needed to open the table. Keep Play again focused on results and offer Next after a qualifying clear.

Pair Silver Bell’s twin round bumpers with a pale silver eight. Give Iron Horse a straight timber with iron straps and a red stripe on the heavy eight. Keep the star, dashed ring and cream roundel on both. Draw from the [shared obstacle coordinates](src/game/table.ts) and explain the difference in mass beside the table. See the [verification traces](docs/PLAN.md#saloon-circuit-verification).

## Identity and assets

[The Bandit](assets/brand/mark.svg) wears a low caramel hat, a single brass star and a red scarf. Keep the 8 readable. Use the full mascot in menus and result screens. On the table use the circular eight without the costume. The simplified tab icon drops the star.

The [wordmark](assets/brand/wordmark.svg) stacks ivory BANKSHOT over larger gold BANDIT with a red sign-painter’s shadow. Preserve the three stars, side rules and proportions. Keep one small star of breathing room. Below 180 CSS px pair the badge with a plain text title.

Use the [Copper Spur painting](assets/brand/copper-spur.png) with the mascot and lamp to the right. Place text on the deep green left side. Protect the cue ball, the gap before impact and the number 8 in every crop. Set Ködade Arcade once above the title.

| Surface | Exports |
| --- | --- |
| Repository | [1600 × 500 header](assets/brand/repo-header.png) |
| Link previews | [1200 × 630 sharing card](public/bankshot-bandit-social.png) |
| Browser | [SVG](public/icons/favicon.svg) · [16](public/icons/icon-16.png) · [32](public/icons/icon-32.png) |
| Home screen and app | [180](public/icons/icon-180.png) · [192](public/icons/icon-192.png) · [512](public/icons/icon-512.png) · [1024](public/icons/icon-1024.png) |
| Table | [Instruments](public/icons/instruments.svg) · cue, bank, bounty, barrel, pocket, power |
| Menus | [Controls](public/icons/controls.svg) · play, pause, restart, sound, muted, expand, close |

Use the 24 × 24 symbols by ID with currentColor. Label icon buttons for screen readers. Keep promotional PNGs out of the game loop.

## Color and lettering

| Color | sRGB | Use |
| --- | --- | --- |
| Saloon green | `#082925` | Background, status plates, text on gold |
| Ivory | `#FFEBC2` | Primary text, cue and rail inlays |
| Brass | `#FFB84E` | Bounties, buttons and active shot |
| Bandana | `#DB452A` | Scarf, scratch symbol, barrel warning |
| Felt | `#117A70` | Playing surface |
| Eight | `#17181A` | Eight ball, lettering inside roundels and deep edges |

Use ivory or brass on solid saloon green for small labels. Keep red for accents and pair it with a scratch symbol or word. Use a 3 px ivory focus ring with a dark gap.

| Role | Family | Desktop / compact |
| --- | --- | --- |
| Saloon and table names | Rye 400, Rockwell, serif | 40 / 24 px |
| Shot count and results | Alfa Slab One 400, Rockwell, serif | 42 / 26 px |
| Instructions and buttons | Zilla Slab 700, Georgia, serif | 22 / 18 px |
| Scores, keys and small labels | IBM Plex Mono 600, monospace | 18 / 14 px |

Use tabular figures and 0.08em tracking on uppercase labels. Use fallbacks until the font files and notices are bundled locally. The logo has outlined lettering.

## Game screen and feedback

Place the saloon name at upper left, wanted count in the center and shots, mute and pause at upper right. Keep the power meter below the rail with one short instruction. Use an 8 px spacing grid. Keep HTML controls outside the canvas and at least 48 × 48 CSS px.

1. **Aim** — Drag back from the cue ball to set direction and power. Arrow keys rotate aim. Hold Space to build power and release to shoot. Escape or a canceled pointer clears the aim without spending a shot.
2. **Release** — Spend exactly one shot. Give the cue a short forward stroke. Play one dry click, a lower knock for a rail and a soft leather drop for a pocket. Keep detection independent of audio.
3. **Settle** — Lock new shots until every moving body settles. Update each pocketed ID once. Resolve a final-shot win before showing the empty-shot state. On a scratch show the cue return location.
4. **Results** — Stamp the completed poster, show the shots used and focus the next action. Allow immediate replay from the same layout. Move score chains and barrel bonuses to M2.

Pause on lost focus and resume deliberately. Reduced motion removes shake, chalk dust, elastic stamps and decorative speed lines. Preserve ball travel, shadows and the aiming guide. Provide visible equivalents for each sound.

## Web page

Lead with the wordmark, a short challenge and the painting. Use a 1200 px maximum width, 32 px gutters and about 40% of the width for text. While M0 is current, label the static preview and provide a source link. Once playable, make **Play the Copper Spur** the primary action. Show a single illustrated bank and the controls below it.

Below 720 px stack the title and painting with 16 px gutters. Fit the entire table without clipping the pockets. In portrait, let the HUD wrap and keep the drag target forgiving. Offer landscape play without forcing rotation. Keep the aim active when a captured pointer leaves the cloth. Provide keyboard navigation and restore focus after closing a menu.

## Review

Inspect the icon at 16 and 32 px and both promotional crops at thumbnail size. Test mouse, keyboard and a real touch device. Check a rail graze, a bank beside the side pocket, a post collision, a scratch, an interruption during aim and a retry while balls are moving. Record the viewport, device and input used for each playtest.
