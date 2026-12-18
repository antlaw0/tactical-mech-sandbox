# Tactical Mech Sandbox

Audio-first, accessible, turn-based tactical mech combat. Current prototype: **0.36.9**.

[Launch current playtest](https://antlaw0.github.io/tactical-mech-sandbox/?v=369)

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

During combat the battlefield stays visible. Unit, Weapons, Move, Tactics, Intel, Commands, Log and Mission switch the command panel. The map toolbar includes Open commands, Fit, Zoom, Center and Expand/Restore. Open commands restores the dock if expanded. Commands has keyboard mode, Settings, Help, and collapsed Cursor and unit commands / Camera controls. Use the native controls for touch, voice-control or switch access; they do not require keyboard shortcuts. On iPhone, explore squares by touch and double-tap to act, or use the cursor controls. End round remains available in the dock.

Settings → Accessibility and display settings holds square announcement detail, single-key gameplay shortcuts, grid labels and cursor pulse; preferences persist locally. Turning off single-key shortcuts leaves arrows, Enter, Home, modified E/F shortcuts and native buttons working. Help includes generated keyboard instructions and touch guidance. Alt+Shift+G enters keyboard mode; Tab/Shift+Tab exits. The command input is pinned below desktop combat telemetry; on smaller/touch layouts open it from Commands or Log. F2 or Alt+Shift+C focuses the same input during a mission. If NVDA intercepts a shortcut, enter focus mode with NVDA+Space or use the native button. Type or use your operating system’s dictation, then press Enter or Issue order. No microphone access is requested by the game. Enter submits and clears a successful order; rejected orders stay editable. Up and Down recall up to 50 recent submissions within the mission, including failed orders; Escape returns to battlefield keyboard mode. Type help, help move, squad, or weapons for command syntax and public friendly names/loadouts. Command-only responses appear in the combat log; combat events retain their existing classifications.

**Typed tactical orders:** Try `Atlas move to G3` (or `Golf three`), `Viper overwatch with sniper rifle`, `Atlas report status`, `Atlas attack Enemy 1 with autocannon`, `Viper fire sniper rifle at Enemy 1`, `Viper reload sniper rifle`, `Atlas aim`, `Atlas brace`, `Atlas evade`, `select Viper`, `read square G3`, `scan battlefield`, `undo`, `repeat`, `skip presentation`, or `end turn`. Use one order at a time; omitted friendly callsigns use the active mech. Named orders select that friendly mech. Coordinates use row letters and column numbers; use exact public contact and weapon names (include mount names or squad numbers if ambiguous). Existing availability, resource costs and confirmation dialogs still apply. Use native menus for advanced actions not yet supported by the parser.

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

