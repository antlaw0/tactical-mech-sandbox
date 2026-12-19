# Tactical Mech Sandbox

Audio-first, accessible, turn-based tactical mech combat. Current prototype: **0.37.6**.

[Launch current playtest](https://antlaw0.github.io/tactical-mech-sandbox/?v=376)

Configure a squad of up to five mechs, select an encounter, customize Atlas/Viper equipment in the garage, and start a playtest. The default First Contact scenario uses fog of war; choose another map for full visibility. The game runs locally in the browser; no server or multiplayer yet.

## Strategic campaign prototype

Choose **Strategic campaign** from the main menu and create a company. The command center starts with Atlas, Viper, 10,000 CR and three replenishing seeded contracts (routine, moderate, high risk). Select a deployment squad, then use the Mission / job board table to review and accept a contract. Main missions and Special missions have separate tabs and are empty until authored content is implemented. Use Left/Right or Home/End to move among tabs, and More info to open a modal briefing with rewards, known threats, parameters and bonus objectives. Escape or Close mission details returns focus to the triggering button. Accept saves the contract and immediately deploys into the existing tactical combat interface. On victory, open Mission → Return to command center and review debrief. An unfinished deployment can be abandoned from Mission; payment is forfeited and time, ammo and armor consequences are recorded.

- Credits, equipment ownership, spare parts, armor, jobs and the simulated clock save automatically in this browser, separately from sandbox garage builds.
- Ammo consumption is charged on settlement (energy weapons incur no per-shot fee); armor repair/recovery is charged only when purchased. Daily salaries and base upkeep are charged when time advances across payroll.
- Shop purchases install compatible parts, and removed parts become owned spares. Repair damaged mechs before changing their equipment. A destroyed chassis can be recovered for credits, including an overdraft if no other mech is operational.
- Time advances in explicit steps or through operations; no offline progression. Reloading while a mission is in progress lets you resume from the saved deployment start, **not** the last combat turn. Save-policy enforcement is deferred. Use one campaign tab at a time.
- All starting prices, pay rates, costs and rewards are provisional playtest values. The independent tactical sandbox remains available. Story and special missions, personnel ratings, research and multiplayer are not implemented.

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

Settings → Accessibility and display settings holds square announcement detail, single-key gameplay shortcuts, grid labels and cursor pulse; preferences persist locally. Turning off single-key shortcuts leaves arrows, Enter, Home, modified E/F shortcuts and native buttons working. Help includes generated keyboard instructions and touch guidance. Alt+Shift+G enters keyboard mode; Tab/Shift+Tab exits. The command input is pinned below desktop combat telemetry; on smaller/touch layouts open it from Commands or Log. F2 or Alt+Shift+C focuses the same input during a mission. If NVDA intercepts a shortcut, enter focus mode with NVDA+Space or use the native button. Type or use your operating system’s dictation, then press Enter or Issue order. Native voice commands are optional; the typed console never needs microphone permission. Enter or Issue order always clears the typed input, including rejected and canceled orders; Up recalls the submitted text. Up and Down recall up to 50 recent submissions within the mission, including failed orders; Escape returns to battlefield keyboard mode. Type help, help move, squad, or Viper weapons for command syntax and public friendly names/loadouts. Use unit–action–target (Atlas moveto F5; Atlas heavy artillery Reaper; Atlas ap), or natural phrases (Atlas, advance to Foxtrot five; Atlas engage Reaper with heavy artillery). Compact weapon names work. AP reports current and maximum AP; status reports broader resources. Atlas report position (or Atlas position) returns the current grid coordinate in telemetry without game-generated TTS or pilot dialogue. Position reports can also name a current public enemy contact and never change selection. Say “end turn” in active voice mode, or “Tactical command, end turn” in passive mode. A broad weapon designation lists matching equipped mounts without acting. Reply with the weapon name, mount, or numbered choice (weapon two), recall and edit the original with Up, or type cancel. A fresh command, committed combat action, end round, Escape from the console, or mission restart/exit discards the pending clarification. Passive voice replies require the wake phrase as usual. Dedicated pilot radio responses now acknowledge validated typed/dictated/voice orders, ask for missing or ambiguous weapon/target/destination details, report rejection or misunderstanding, and confirm explicit cancellation. Exact choices and reasons remain announced and logged. An unresolved friendly identity does not select a guessed speaker. Confirmed combat results outrank ordinary command acknowledgments; radio still respects mute, priority and speech availability. Only current public contacts are eligible. Command-only responses appear in the combat log; combat events retain their existing classifications.

**Typed tactical orders:** Try `Atlas move to G3` (or `Golf three`), `Viper overwatch with sniper rifle`, `Atlas report status`, `Atlas attack Enemy 1 with autocannon`, `Viper fire sniper rifle at Enemy 1`, `Viper reload sniper rifle`, `Atlas aim`, `Atlas brace`, `Atlas evade`, `select Viper`, `read square G3`, `scan battlefield`, `undo`, `repeat`, `skip presentation`, or `end turn`. Use one order at a time; omitted friendly callsigns use the active mech. Named combat orders select that friendly mech; contact reports leave the current selection unchanged. Coordinates use row letters and column numbers; use exact public contact and weapon names (include mount names or squad numbers if ambiguous). Existing availability, resource costs and confirmation dialogs still apply. Use native menus for advanced actions not yet supported by the parser.

**Contact reports:** `Atlas targets` or `Atlas contacts` lists current known enemies from Atlas's position. `Atlas show visual targets` lists direct visual contacts, `Atlas report radar contacts` lists radar-only contacts, `Atlas shared contacts` lists contacts seen by other squadmates, and `Atlas friendlies` lists other living allies. Omit Atlas to report from the active mech. Each entry includes the public name, square, relative directions, Manhattan range and firing line of sight, including known blockers. An unidentified blip remains a numbered radar contact. Maps without fog have known contacts rather than radar sensing. Empty reports are explicit. These are read-only commands; optional assistant speech reads the report when idle.

**Native voice commands:** Open Settings → Accessibility and display settings → Voice commands, check Enable voice commands on this device, and select a mode. Active hold: hold F8, speak one order, and release (wait for the listening indicator). Active toggle: press F8 to start and stop listening. Passive: toggle with F8 and start each utterance with “Tactical command”, e.g. “Tactical command, Viper overwatch with sniper rifle”. The Voice button always offers a native toggle, including on touch devices. Voice orders use the same parser, costs, and confirmation dialogs; recognized orders appear in telemetry, without overwriting a typed draft. Recognition pauses during game-generated pilot/assistant speech and confirmations; headphones are recommended because external screen-reader speech cannot be detected reliably. The browser may send audio to its recognition provider. Enable and mode preferences persist in this browser until changed; the listening state never persists. No microphone starts on load, restart, or return from a hidden tab. Browser support and microphone permission are required; system dictation and typed commands remain available.

On desktop (wide, tall viewport with a fine pointer), Combat telemetry stays beneath the active command panel. Read color-coded and explicitly labeled messages in chronological order; scroll back to pause automatic following, or choose Jump to latest. Mobile and smaller viewports retain the existing Log panel, newest-first. The diagnostic report remains separate.

## Audio
Open **Settings – audio** on the menu/garage or in the combat Mission panel. Music, effects, assistant voice and pilot radio have separate enable and volume controls; preferences save on this browser/device. The cash register cue plays once per successful campaign operation that transfers credits, including settlement, payroll and purchases; repairs and new equipment installations use their dedicated effects. Buying a part or paying for repairs sequences the cash cue before the service cue. Music loops across menu screens and changes to combat music until you leave the battlefield. Music lowers automatically during pilot dialogue and assistant speech by default. Audio starts after a browser-accepted click/key activation; hidden tabs pause music. Sequential Tactical presentation is the default. Enable **Always announce pilot hits and misses** (on by default) for protected confirmed result calls. Confirmed destruction has its own cue after weapon impact; unavailable audio, mute and other playback conditions still apply. Use Copy battle report for a diagnostic record including action and pilot playback details. Export again after a transmission finishes to capture its latest status.

## Developer entry points
- [AGENTS.md](AGENTS.md): standing development and documentation policy.
- [PROJECT_MAP.md](PROJECT_MAP.md): source/module routing and test commands. Start here.
- [GAME_DESIGN.md](GAME_DESIGN.md): current mechanics and constraints.
- [ARCHITECTURE.md](ARCHITECTURE.md): implementation and interface contracts.
- [ROADMAP.md](ROADMAP.md): current status, proposals and verification backlog.
- [STRATEGIC_DESIGN.md](STRATEGIC_DESIGN.md): campaign design and implemented first-slice tactical integration boundary.
- [CHANGELOG.md](CHANGELOG.md): historical releases and balance experiments.

Static native ES modules; no build step. Node 22+ for automated tests. Use the test commands in PROJECT_MAP.md; actual browser/audio and assistive-technology testing remains necessary.


