# Tactical Mech Sandbox

Audio-first, accessible, turn-based tactical mech combat. Current prototype: **0.36.5**.

[Launch current playtest](https://antlaw0.github.io/tactical-mech-sandbox/?v=365)

Configure a squad of up to five mechs, select an encounter, customize Atlas/Viper equipment in the garage, and start a playtest. The default First Contact scenario uses fog of war; choose another map for full visibility. The game runs locally in the browser; no server or multiplayer yet.

## Controls
Enter keyboard battlefield mode with **Alt+Shift+G** (NVDA+Space if browse mode intercepts commands). Native buttons provide mobile and keyboard equivalents.

| Key | Action |
|---|---|
| Arrow keys / Enter / Home | Explore / activate square / return to active mech |
| F / E | Nearest other friendly (command) / enemy (select) |
| Alt+F/E or Ctrl+F/E | Cycle in line of sight or all known by distance; add Shift to reverse |
| S / A / B / V | Status (AP first) / Aim / Brace / Evade |
| O / Q / L | Overwatch / utility / reload |
| T / P / D | Targeting actions / attack forecast / assess danger |
| N / U / R | Scan nearby terrain / undo safe move / repeat result |
| G / F1 | Toggle interior coordinates / keyboard help |
| Escape / Tab or Shift+Tab | Skip current enemy presentation or stay on board / leave keyboard mode |

During combat the battlefield stays visible; choose Unit, Weapons, Move, Tactics, Intel, View, Log or Mission to replace the command panel. The map toolbar is before the square grid: Fit entire battlefield, Zoom out, Zoom in, Center view on cursor, Commands (skip to panel navigation), Expand battlefield / Restore command panels. View offers explicit pan directions, centering on the active mech, cursor exploration and coordinate settings. The viewport follows the cursor, but camera controls never move mechs. On iPhone, explore squares by touch and double-tap to act, or use View’s direction and Activate cursor square controls. The native action dialog occupies the dock with a persistent Cancel. End round is always available when the dock is open.

On desktop (wide, tall viewport with a fine pointer), Combat telemetry stays beneath the active command panel. Read color-coded and explicitly labeled messages in chronological order; scroll back to pause automatic following, or choose Jump to latest. Mobile and smaller viewports retain the existing Log panel, newest-first. The diagnostic report remains separate.

## Audio
Open **Settings – audio** on the menu/garage or in the combat Mission panel. Music, effects, assistant voice and pilot radio have separate enable and volume controls; preferences save on this browser/device. Music loops across menu screens and changes to combat music until you leave the battlefield. Music lowers automatically during pilot dialogue and assistant speech by default. Audio starts after a browser-accepted click/key activation; hidden tabs pause music. Sequential Tactical presentation is the default. Enable **Always announce pilot hits and misses** (on by default) for protected confirmed result calls. Confirmed destruction has its own cue after weapon impact; unavailable audio, mute and other playback conditions still apply. Use Copy battle report for a diagnostic record including action and pilot playback details. Export again after a transmission finishes to capture its latest status.

## Developer entry points
- [AGENTS.md](AGENTS.md): standing development and documentation policy.
- [PROJECT_MAP.md](PROJECT_MAP.md): source/module routing and test commands. Start here.
- [GAME_DESIGN.md](GAME_DESIGN.md): current mechanics and constraints.
- [ARCHITECTURE.md](ARCHITECTURE.md): implementation and interface contracts.
- [ROADMAP.md](ROADMAP.md): current status, proposals and verification backlog.
- [CHANGELOG.md](CHANGELOG.md): historical releases and balance experiments.

Static native ES modules; no build step. Node 22+ for automated tests. Use the test commands in PROJECT_MAP.md; actual browser/audio and assistive-technology testing remains necessary.

