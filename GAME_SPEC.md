# Glowline Rush Game Spec

Last updated: 2026-06-14

## Status

Glowline Rush is an implemented browser arcade game built with Phaser 3 and Vite. This spec documents the current game as the baseline build blueprint, plus open decisions for future iterations.

## Product Summary

Glowline Rush is a comedic luxury med spa arcade management game. The player controls a med spa owner moving across four treatment-room lanes, serving incoming clients, catching return items, clearing disruptions, collecting tips, and spending banked tips on permanent upgrades between runs.

The game should feel fast, readable, polished, and lighthearted. The core pressure comes from choosing what to handle first: serve clients before they reach reception, catch returns before they are missed, clear hazards before reputation drops, and grab tips when the lane is safe.

## Target Platform

- Browser game.
- Desktop keyboard support.
- Touch/tablet support through on-screen controls and lane tapping.
- Fixed logical resolution of `1280 x 720`.
- Phaser scale mode fits and centers the canvas in the viewport.

## Tech Stack

- Runtime: Browser JavaScript, ES modules.
- Game engine: Phaser 3.
- Build tool: Vite.
- Persistence: `window.localStorage`, with in-memory fallback if browser storage is unavailable.
- Assets: Generated at runtime with Phaser graphics. No external image or audio files are required in the current build.
- Audio: Web Audio API tones and procedural looping music.

## Run And Build

Install dependencies:

```bash
npm install
```

Run locally:

```bash
npm run dev -- --port 5173
```

Build production output:

```bash
npm run build
```

Production files are written to `dist/`.

## Scene Flow

1. `BootScene`
   - Loads save state.
   - Stores save and storage availability in the Phaser registry.
   - Starts preload.

2. `PreloadScene`
   - Generates all current textures procedurally.
   - Starts title screen.

3. `TitleScene`
   - Shows game title, current banked tips, quick controls, start button, upgrade shop button, SFX toggle, and music toggle.

4. `GameScene`
   - Runs the playable arcade session.
   - Starts with a tutorial overlay.
   - Handles movement, client spawning, services, returns, tips, disruptions, scoring, combos, reputation, levels, pause, and run end.

5. `GameOverScene`
   - Shows final run stats.
   - Offers `RUN SUMMARY` or `TRY AGAIN`.

6. `SummaryScene`
   - Deposits run tips into the persistent bank.
   - Updates total runs, total tips, best score, best level, and best combo.
   - Offers upgrade shop or next run.

7. `ShopScene`
   - Displays permanent upgrades.
   - Lets the player spend banked tips.
   - Offers start next run or title.

## Core Gameplay Loop

1. Clients enter from the treatment wing on the right side of a lane and move left toward reception.
2. The player moves between lanes and horizontally near reception.
3. Pressing the action button prioritizes nearby returns, then nearby disruptions, then dispatches a service item.
4. Service items travel rightward and serve the first matching-lane client they hit.
5. Served clients may spawn tips and return items.
6. Tips drift left and expire after time or when they leave the playable area.
7. Returns drift left and must be caught before they reach reception.
8. Disruptions spawn in lanes and must be cleared before their timers expire.
9. Successful actions add score and extend the combo window.
10. Misses and ignored hazards reduce reputation and break combo.
11. When reputation reaches zero, the run ends.
12. Completing a level requires serving the target number of clients for that level and clearing active clients, service items, and returns.
13. Between runs, collected tips can be deposited and spent on upgrades.

## Player Controls

Keyboard:

- Move up/down lanes: `W/S` or arrow up/down.
- Move horizontally: `A/D` or arrow left/right.
- Act: `Space` or `Enter`.
- Pause: `P` or `Esc`.

Touch/tablet:

- `UP` and `DOWN` buttons change lane.
- `SERVICE` performs the action.
- `II` toggles pause.
- Tapping a lane selects the nearest lane and sets the owner target X position.

## Action Priority

When the player presses the action button during a run:

1. If a return item is nearby in the current lane, catch it.
2. Else, if a disruption is nearby in the current lane, clear it.
3. Else, dispatch a service item.

Service dispatch is blocked if:

- The dispatch cooldown has not elapsed.
- The number of outgoing service items has reached the current upgrade limit.
- A blocking disruption exists in the current lane.

## World Layout

Logical dimensions:

- Width: `1280`.
- Height: `720`.

Key horizontal positions:

- Lane start X: `120`.
- Lane end X: `1160`.
- Player min X: `118`.
- Player max X: `530`.
- Service despawn/fail X: `1190`.
- Client/return fail X: `116`.

## Lanes

| Lane ID | Display Name | Short Name | Y | Service | Return Item | Disruption Flavor |
| --- | --- | --- | ---: | --- | --- | --- |
| `botox` | Botox Studio | Botox | 164 | Touch-Up Tray | Consent Form | Touch-up request |
| `redlight` | Red Light Suite | Red Light | 288 | Glow Timer | Session Card | Machine cooldown |
| `facial` | HydraGlow Room | HydraGlow | 412 | Serum Packet | Product Basket | Cleanup spill |
| `laser` | Laser & IV Lounge | Laser/IV | 536 | Prep Cart | Rolling Cart | Prep delay |

## Client Types

| ID | Name | Speed Mod | Score | Tip Chance | Tip Value | Return Chance | Rep Loss | Hits | Behavior |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `standard` | Standard | 1.00 | 90 | 34% | 12 | 42% | 1 | 1 | Baseline pacing and returns. |
| `vip` | VIP | 0.86 | 180 | 72% | 26 | 58% | 2 | 1 | Higher reward, higher penalty if missed. |
| `impatient` | Impatient | 1.32 | 110 | 25% | 10 | 35% | 1 | 1 | Moves fast and accelerates near reception. |
| `influencer` | Influencer | 0.97 | 140 | 45% | 18 | 50% | 1 | 1 | May trigger review disruptions. |
| `nervous` | First-Timer | 0.78 | 150 | 40% | 16 | 48% | 1 | 2 | Requires two service hits. First hit slows them and grants a reassurance score. |

Client spawn mix:

- Standard clients are always common.
- First-timers can appear from level 1.
- Impatient and VIP clients appear from level 2.
- Influencers appear from level 3.

## Disruptions

| ID | Name | Lane | Duration | Blocking | Clear Score |
| --- | --- | --- | ---: | --- | ---: |
| `touchup` | Touch-up Request | Botox | 6700 ms | No | 75 |
| `cooldown` | Cooldown Alarm | Red Light | 6200 ms | Yes | 95 |
| `spill` | Serum Spill | HydraGlow | 7000 ms | No | 80 |
| `prep` | Prep Delay | Laser/IV | 6400 ms | Yes | 95 |
| `phone` | Reception Call | Any lane | 6200 ms | No | 70 |
| `double` | Double Booking | Any lane | 5900 ms | No | 110 |
| `review` | Review Moment | Any lane | 5200 ms | No | 130 |

Rules:

- Level 1 initially avoids disruptions for the first 18 seconds unless forced.
- Level 1 random disruption pool is limited to touch-up, spill, and review.
- Later levels can spawn the full disruption set.
- Disruption duration decreases by `260 ms` per level, with a minimum of `3200 ms`.
- Ignored disruptions cost 1 reputation.
- Blocking disruptions cause service attempts in that lane to fail and cost 1 reputation.
- Double Booking immediately spawns an additional client.

## Level Progression

Level target formula:

```text
clients_to_serve = 10 + (level - 1) * 4
```

Base tuning:

- Base spawn delay: `1420 ms`.
- Minimum spawn delay: `470 ms`.
- Spawn delay decreases by `138 ms` per level, with random variance from `-220 ms` to `+180 ms`.
- Base client speed: `55`.
- Client speed increases by `8` per level.
- Base return speed: `160`.
- Return speed increases by `10` per level.
- Base service speed: `430`.

Level completion:

- The player must serve the level target.
- Active clients, outgoing services, and returns must be cleared.
- Completion grants `400 + level * 100` base score.
- A short intermission overlay appears before the next level starts.

## Reputation

- Runs start with `5` reputation.
- Reputation loss breaks combo.
- Reputation reaches zero: run ends.

Reputation losses:

- Client reaches reception: client-specific reputation loss.
- Return reaches reception: `1`, unless auto-catch upgrade saves it.
- Wrong service reaches the far end with no target: `1`.
- Ignored disruption: `1`.
- Service attempt blocked by blocking disruption: `1`.

## Scoring

Score is modified by both combo multiplier and Luxury Branding score modifier.

Base scoring events:

- Standard client served: `90`.
- VIP served: `180`.
- Impatient client served: `110`.
- Influencer served: `140`.
- First-timer served: `150`.
- First-timer reassurance hit: `55`.
- Return caught: `80`.
- Tip collected: `30 + tip value`.
- Auto-caught missed return: `60`.
- Disruption cleared: disruption-specific score.
- Level completed: `400 + level * 100`.

## Combo

Combo behavior:

- Successful service, return catch, tip pickup, and disruption clear increase combo.
- Combo window: `5200 ms`.
- Combo resets on reputation loss or when the combo window expires.
- Best combo is tracked for the run and persistent stats.

Score multiplier:

```text
multiplier = min(6, 1 + floor(combo / 5))
```

Tip chance includes a combo bonus:

```text
tip_chance = client_tip_chance + tip_magnet_bonus + combo_multiplier * 0.015
```

Clamped between `5%` and `92%`.

## Tips And Economy

Tips:

- Spawn from served clients based on client type, upgrades, and combo.
- Move slowly left through their lane.
- Can be collected by being near the player in the same lane.
- Fade after `6600 ms`.
- Despawn after `8600 ms` or when they pass reception.

Tip value:

```text
floor(base_client_tip_value + product_upsell_bonus + max(0, combo_multiplier - 1) * 2)
```

Banking:

- Run tips are tracked separately from persistent bank tips.
- `SummaryScene` deposits run tips into the persistent bank.
- Banked tips are used to buy permanent upgrades.

Open product decision:

- In the current build, choosing `TRY AGAIN` from `GameOverScene` starts a new run without visiting `SummaryScene`, so run tips are not deposited. Decide whether this is intended risk/reward, a UX shortcut, or a bug to fix.

## Permanent Upgrades

Upgrade costs by level:

| Current Level | Cost To Buy Next Level |
| ---: | ---: |
| 0 | 100 |
| 1 | 220 |
| 2 | 480 |
| 3 | 950 |
| 4 | 1900 |

All upgrades currently max at level 5.

| ID | Name | Effect |
| --- | --- | --- |
| `sprintTraining` | Sprint Training | Owner move speed increases by 9% per level. |
| `fasterHands` | Faster Hands | Dispatch cooldown decreases by 8% per level, minimum 170 ms. |
| `multiArmRig` | Multi-Arm Assistant Rig | Increases outgoing services from 1 to 2 at levels 1-3, and 3 at levels 4-5. |
| `tipMagnet` | Tip Magnet | Tip chance increases by 4% per level; pickup radius increases by 18 px per level. |
| `calmingPresence` | Calming Presence | Client speed decreases by 5% per level, minimum 65% of base. |
| `roomEfficiency` | Room Efficiency | Service speed increases by 6% per level. |
| `autoCatchReflex` | Auto-Catch Reflex | Missed-return save chance increases by 12% per level. |
| `luxuryBranding` | Luxury Branding | Score modifier increases by 6% per level. |
| `productUpsell` | Product Upsell | Tip value increases by $2 per level. |
| `recoveryCartWheels` | Recovery Cart Wheels | Return speed decreases by 6% per level, minimum 55% of base. |

## Save Data

Save key:

```text
glowline-rush-save-v1
```

Persistent fields:

- `bankTips`
- `totalTipsEarned`
- `runs`
- `bestScore`
- `bestLevel`
- `bestCombo`
- `upgrades`

Requirements:

- Save data should normalize gracefully when new upgrades or fields are added.
- If localStorage is unavailable, gameplay should continue using an in-memory save and the title should show a storage warning.

## HUD Requirements

In-run HUD should display:

- Score.
- Reputation.
- Level.
- Combo multiplier and raw combo count.
- Tips collected this run.
- Persistent bank tips.
- Current objective/status line.

Pause overlay should provide:

- Resume.
- End run.

Tutorial overlay should introduce:

- Serving clients before reception.
- Catching returning items.
- Collecting tips.
- Clearing disruptions.
- Building combos.

## Visual Direction

Current visual style:

- Bright spa-inspired palette.
- Clean lane bands for readability.
- Procedural character, service, return, tip, sparkle, and disruption sprites.
- No external art assets.

Art requirements for future asset pass:

- Keep lanes and object silhouettes highly readable at speed.
- Preserve distinct color/shape language for each client type and disruption.
- Avoid visual clutter around the player action zone.
- Maintain clear feedback for success, failure, combo, and reputation loss.

## Audio Direction

Current audio:

- Procedural Web Audio tones for service, tips, combo, failure, clicks, and clears.
- Simple repeating music pattern.
- SFX and music toggles on title screen.

Future audio requirements:

- Keep feedback sounds short and responsive.
- Failure and reputation loss should be unmistakable.
- Combo milestones should sound rewarding without masking moment-to-moment cues.

## Acceptance Criteria

The current baseline build is acceptable when:

- `npm run build` completes successfully.
- `npm run dev -- --port 5173` serves the game locally.
- Title screen can start a run.
- Tutorial can be dismissed with `Space`, `Enter`, or the tutorial button.
- Player can move between all four lanes and horizontally within the player bounds.
- Service items dispatch, hit clients, and fail if sent down an empty lane.
- Clients can be served, missed, and scored correctly.
- First-timer clients require two service hits.
- Returns can spawn, be caught, be missed, and be auto-caught when upgraded.
- Tips can spawn, be collected, and contribute to run tips.
- Disruptions can spawn, be cleared, expire, and block service when marked blocking.
- Reputation reaches zero and transitions to game over.
- Run summary deposits tips into the persistent bank.
- Upgrade purchases spend banked tips, increase upgrade levels, and persist.
- SFX and music toggles work after browser audio is unlocked.
- Game remains playable with keyboard and touch controls.

## Open Decisions And Backlog

- Decide whether `TRY AGAIN` should deposit tips, warn the player, or intentionally discard undeposited tips.
- Add a visible reset-save option if this is meant to be replayed/tested often.
- Consider adding a stats screen for best score, best level, total runs, and total tips.
- Decide whether runs should have a win condition or remain endless until reputation reaches zero.
- Add automated smoke tests or browser checks for scene boot, title interactions, and build health.
- Consider replacing procedural art/audio with production assets once gameplay is locked.
- Tune level pacing after playtesting, especially hazard density, client speed, and tip value scaling.
- Clarify the target device priority: desktop first, tablet first, or equal support.
