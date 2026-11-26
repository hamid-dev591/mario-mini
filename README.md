# MINI MARIO

A lightweight Phaser 3 + Vite pixel-art platformer with five themed levels, enemies, powers, a coin shop, eight cosmetic hats, level progression, validated local saves, mobile touch controls, and a real FPS monitor. All art and sounds are generated in code — there are no image, audio, or network asset files.

## Requirements

- Node.js 18 or newer (20+ recommended) and npm

## Install and run

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173/`). The game starts at the main menu.

## Menus

- **Main Menu** — Continue (when a save exists), Play, New Game, Level Select, Shop, Settings, Credits, Exit, and Reset Progress (when a save exists). Navigate with `↑`/`↓` or `W`/`S`, select with `Enter`.
- **Level Select** — five level cards with names, themes, previews, best scores, best times, coin records, and lock states. A level unlocks when the previous one is completed. Arrow keys/WASD change selection; `Enter` starts; `Esc` returns.
- **Shop** — two tabs:
  - **Power-ups** — buy consumables for use during gameplay.
  - **Hats** — buy, equip, and unequip cosmetic hats. Price and confirmation details are shown before a purchase.
- **Settings** — six tabs:
  - **Audio** — master, music, and sound-effects volumes plus mute. Sounds are original generated WebAudio tones; no music is bundled.
  - **Display** — fullscreen, pixel-perfect rendering, and current display mode.
  - **Animation** — animation switches, animation speed, and Performance Mode (disables decorative motion and effects).
  - **Controls** — key rebinding for Move Left, Move Right, Jump, and Pause. `Esc` cancels capture; duplicate bindings are swapped.
  - **Touch** — touch controls Auto/On/Off, button size, opacity, layout preset, vibration (where supported), and Reset Touch Settings.
  - **FPS** — Show FPS, FPS position, debug info, and Performance Mode.
- **New Game** and **Reset Progress** both ask for confirmation. Reset Progress clears progression only; settings are kept. Reset Settings also asks for confirmation.

## Controls

- Move: `A`/`D` or `←`/`→` (or custom bindings)
- Jump: `Space` (or custom binding)
- Pause: `P` (or custom binding)
- Main menu / back: `Esc`
- Powers: `1`–`6` in the order shown in the shop
- Touch: Left, Right, Jump, and Pause buttons during gameplay

## Levels

| # | Level | Theme | Main mechanics |
|---|-------|-------|----------------|
| 1 | Green Hills | Bright hills | Tutorial platforms, spikes, a checkpoint, a secret ledge, walker and jumper enemies |
| 2 | Forgotten Forest | Forest | Moving platforms, bounce pads, ambushing enemies, two checkpoints, a hidden grove |
| 3 | Crystal Caves | Cave | Falling platforms, falling rocks, flyers and chasers, a crystal secret |
| 4 | Frozen Peaks | Ice | Slippery ice zones, mixed moving platforms, heavy enemies, a frozen cache |
| 5 | Dark Fortress | Fortress | Breakables, rocks, all enemy types, three checkpoints, a 5-hit boss and locked gate |

Each level has distinct hand-authored tile maps, themed generated scenery, coins, hazards, checkpoints, a goal flag, and at least one secret area. Difficulty rises through more enemies, hazards, and mechanics. Reaching the goal shows **Level Complete!** with score, time, coins, secrets, enemies, reward, best time, and wallet; beating level 5 shows **All Levels Clear!**.

## Enemies and mechanics

- **Walker** — patrols a fixed range.
- **Jumper** — periodically leaps while patrolling.
- **Chaser** — moves toward the player when nearby.
- **Flyer** — hovers in a sine wave and patrols horizontally.
- **Heavy** — slow, takes two stomps, and is briefly stunned by the first.
- **Boss** — five hit points, jumps toward the player, and opens the final gate when defeated.

Stomp an enemy by falling onto it; side contact costs a heart. Defeating an enemy for the first time in a level awards 1 coin. Enemy defeats, secrets, and level clear rewards are recorded per level so they cannot be claimed twice.

Ground enemies are spawned from real level surfaces with `spawnEnemyOnPlatform()`: the helper clamps the spawn inside safe platform bounds and aligns the body's feet to the surface before validation. Patrols use a throttled downward probe ahead of the leading foot, so walkers turn at edges and walls instead of dropping into pits. Movement states are `WALK`, `TURN`, `AIR` for intentional jumps, `FALL_RECOVERY` for accidental falls, and `STUNNED`; a fallen enemy resets to its validated spawn point. Flyers skip tile collisions so moving platforms cannot push them out of their hover lane.

Other mechanics include one-way platforms, moving platforms, timed falling platforms, bounce pads, breakable blocks, lava and spike hazards, falling rocks, ice patches that change acceleration and friction, secret zones, and checkpoint flags that change colour when activated.

## Powers

Powers are bought in the shop and consumed with keys `1`–`6` during play.

| Power | Price | Effect |
|-------|-------|--------|
| Shield | 20 | Absorbs the next damage event; lasts until used |
| Speed Boost | 25 | 45% faster movement for 12 seconds |
| Double Jump | 35 | One extra mid-air jump for 18 seconds |
| Heart Recovery | 15 | Restores 2 hearts, up to the maximum |
| Coin Magnet | 30 | Pulls nearby coins toward you for 14 seconds |
| Invulnerability | 45 | Ignores all damage for 7 seconds |

Temporary effects are cleared on death. Permanent inventory is saved in the wallet/save data.

## Hats

All hats are visual-only cosmetics drawn from generated pixel shapes; they follow the player's position, facing, jump/fall state, and walk bob.

- Classic Cap (starting hat)
- Explorer Hat
- Crown
- Wizard Hat
- Pirate Hat
- Winter Hat
- Shadow Hood
- Golden Hat

## Coins, rewards, and death

- Coins are saved per level; rewards are claimable once per level per save.
- Level clear reward: a base of 30 coins scaled by the fraction of level coins collected, plus 25 for all coins, 15 per secret, 15 for a damage-free clear, and up to 1 coin per second saved under a 120-second target.
- Score: 500 for clearing, 100 per coin, 50 per enemy, 250 per secret, 150 per remaining heart, and 10 per second under the time target.
- The player starts each run with **3 hearts**. Damage gives 1 second of invulnerability with blinking, knockback, and light camera shake.
- **Game Over** shows Retry, Level Select, and Main Menu. Physics is paused behind the dialog.
- On death the player respawns at the latest checkpoint, loses 10% of coins earned in the current run (capped at 8), and loses temporary powers. Unlocks, hats, saved wallet coins, and collected-coin records are preserved.

## Saving

Saves are local-only (`localStorage`); there is no backend, database, DRM, or cloud save.

- Progression save key: `mini-mario:save:v3`
- Legacy key: `mini-mario:save:v1`, migrated from versions 1 and 2
- Settings key: `mini-mario:settings:v1`

The v3 save is validated and clamped on load. Unknown versions and corrupted JSON fall back safely. It stores the wallet, unlocked level count, current level, per-level records (coins, checkpoints, secrets, defeated enemies, best coins/time/score, clears, reward claim), power inventory, owned/equipped hats, stats, and a settings snapshot. Temporary state such as health, velocity, and exact player position is never saved. Reset Progress removes the progression and legacy keys after confirmation while keeping settings.

## Mobile

- Touch devices show Left, Right, Jump, and Pause buttons during gameplay; desktop hides them unless **Touch Controls = ON**.
- Buttons support multiple simultaneous pointers (for example move + jump), use `pointer` events, and disable page scrolling/zoom during gameplay.
- Layout presets: **Corners**, **Low**, and **Compact**. Button size and opacity are configurable.
- Portrait orientation shows a non-blocking rotate-to-landscape suggestion; the game remains playable.
- Vibration is used only when the browser/device supports it and the setting is enabled.

## FPS monitor

Enable **Show FPS** in the FPS tab. It displays Phaser's measured `actualFps` (never a fake value) and can optionally show frame milliseconds and object count. Hidden by default.

## Production build and protection

```bash
npm run build     # minified production build in dist/
npm run preview   # preview the production build
```

The build uses `base: './'` for portable hosting, esbuild minification, `sourcemap: false`, CSS minification, no legal/comment leakage, `console` and `debugger` stripping, and a separate Phaser chunk. There are no secrets, dev-only config values, or private endpoints in the client bundle. Browser JavaScript is still readable and copyable, so this is practical hygiene, not DRM or copy protection.

## Tests

```bash
npm test
```

The Node test suite covers the original level 1 layout and health rules plus five-level data, increasing difficulty, save validation/migration, level completion and reward deduplication, shop validation, death penalties, enemy/secret/checkpoint deduplication, malformed reward inputs, fresh save defaults, enemy spawn clamping/validation, platform selection, air spawns, edge probes, ground-ahead detection, fall recovery, and patrol bounds. Browser checks covered level instantiation, coin/checkpoint/secret/enemy rewards, moving and falling platforms, ice, bounce pads, rocks, the boss gate, completion overlays for all five levels, Game Over/Retry, Pause → Settings → return, touch controls, level select locks, shop purchases/equip/cancel, and reset confirmation. The final browser pass also simulated all five levels long enough to confirm every enemy stayed on its intended support, flyers kept a stable hover lane, walkers/chasers/heavy/boss enemies turned at boundaries, jumpers landed, and no enemy fell out of the level.

## Project structure

```
index.html
src/main.js                  Phaser config and scene registration
src/style.css                Responsive page styling and touch controls
src/core/settings.js         Defaults, LocalStorage migration, bindings, touch/FPS settings
src/core/save.js             Versioned progression save with validation and migration
src/core/health.js           Modular hearts/damage/invulnerability model
src/core/controls.js         Keyboard + touch input combiner
src/core/device.js           Touch/vibration/orientation helpers
src/core/audio.js            Generated WebAudio sounds and volume buses
src/core/animation.js        Animation switches, speed, and tween tracking
src/core/display.js          Fullscreen and pixel-scaling helpers
src/core/catalog.js          Power-up and hat catalogues
src/core/shop.js             Validated purchases, equipping, and power consumption
src/core/powerups.js         Runtime power effects and lifetimes
src/core/progression.js      Completion, checkpoints, rewards, and deduplication
src/core/rules.js            Central reward and death rules
src/level/level1.js          Level 1 tile map and constants
src/level/levels.js          All five level definitions
src/level/themes.js          Generated palettes for each theme
src/level/Scenery.js         Themed generated background scenery
src/level/Level.js           Tile bodies, coins, hazards, mechanics, secrets and goal
src/entities/Player.js       Frame-based character states and responsive movement
src/entities/CosmeticHat.js  Equipped hat rendering and animation
src/entities/enemies/Enemy.js       Six enemy behaviors, movement states and hit handling
src/entities/enemies/EnemyManager.js Validated spawning, updates and contact decisions
src/entities/enemies/spawn.js       Pure spawn geometry, platform selection and validation
src/entities/enemies/navigation.js  Pure edge-probe, recovery and patrol helpers
src/ui/theme.js              Shared colours and text styles
src/ui/sprites.js            Generated original character, coin, enemy and hat textures
src/ui/Backdrop.js           Layered parallax scenery and drifting clouds
src/ui/Widgets.js            Animated pixel buttons, sliders, and panels
src/ui/Hud.js                Hearts, coins, powers, level name and pause button
src/ui/FpsMonitor.js         Real Phaser FPS readout
src/ui/touchControls.js      DOM multi-touch buttons and orientation hint
src/ui/touchSettings.js      Touch settings tab builder
src/ui/fpsSettings.js        FPS monitor settings tab builder
src/ui/overlays.js           Pause, Game Over and Level Complete dialogs
src/ui/confirm.js            Reusable confirmation dialog
src/ui/motion.js             Entrance, hover, and press animations
src/ui/effects.js            Lightweight generated visual effects
src/ui/transitions.js        Scene fades with transition sound
src/scenes/BootScene.js      Texture setup and saved-settings restore
src/scenes/MainMenuScene.js  Main menu and reset/new-game confirmations
src/scenes/LevelSelectScene.js Five level cards, locks, records and previews
src/scenes/ShopScene.js      Shop tabs, purchase confirmations and equipping
src/scenes/SettingsScene.js  Settings, animation, key, touch and FPS configuration
src/scenes/CreditsScene.js   Credits
src/scenes/GameScene.js      Level runtime, camera, combat, rewards, saves and HUD
tests/logic.test.mjs         Node tests for level 1 layout and health rules
tests/progression.test.mjs   Node tests for five-level progression, saves, shop and rewards
tests/enemies.test.mjs       Node tests for spawn geometry, validation and edge detection
vite.config.js               Production minification and chunk settings
```
