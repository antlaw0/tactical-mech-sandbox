# Tactical Mech Sandbox — architecture and developer handoff
Baseline 0.33.2, December 12, 2026. Repository https://github.com/antlaw0/tactical-mech-sandbox (main). Playtest https://antlaw0.github.io/tactical-mech-sandbox/?v=332 . Local working copy previously reported: C:\Users\alawl\Desktop\Game Dev Projects\Tactical Mech Sandbox. GitHub is canonical. User wants ChatGPT to implement directly in repository, not Copilot.

## Read first
Read GAME_DESIGN.md for current mechanics and ROADMAP.md for status. Fetch actual source before modifying; these docs are an index and contract, not a substitute for source. README older sections are historical; latest rules supersede them. Update all affected documentation before completing each development milestone. Do not assume old conversation summaries match current code.

## Runtime
Static HTML/CSS and native ES modules, no bundler or backend. GitHub Pages; cache-busting import and entrypoint query strings used for releases. No external audio assets or network TTS service explicitly required; browser speech implementation may vary. Browser localStorage for garage only, reports session-local. No server or multiplayer implementation yet.
- index.html: setup roster/map selectors, garage, audio controls, battlefield, native action dialog, stats, log, report export, accessible help. Keep element IDs synchronized with main/garage.
- style.css: responsive visual layout, stable grid and sr-only elements; mobile-first accessibility.
- equipment.js: immutable catalog, descriptions, mount validation, presets, instance construction, deriveBuild, movementFor. Weapon definitions own accuracy, damage, range, falloff, AP, ammo/Energy and blast parameters. Shield abilities own resistance and upkeep; physical shields have passive resistances. Stable IDs essential for saved loadouts.
- scenarios.js: 17 map definitions, dimensions, terrain, team anchors, presets and composeEncounter/validateScenario. Independent 1–5 rosters, unique IDs, open nonoverlapping deployment. New maps must retain legal placement and both teams.
- engine.js: source of truth for game state, movement/reachability, LOS, range, attackPreview, damage/resistance, actions, resources, shield toggling and reset, utility and AI, threat assessment, ranked targeting, undo, reaction shots. No DOM dependence. newGame(seed,loadouts,scenario) accepts scenario ID or composed configuration. Unified entities, controller/team/profile metadata. buildUnit derives equipment stats and separate weapon instance magazines. Use engine API rather than duplicate combat logic in UI.
- garage.js: browser-local drafts and named saves, storage key tactical-mech-sandbox.garage.v1, validation, equipment and ammo comparisons, deployment checks. getLoadouts returns mission inputs. Preserve IDs/schema or explicitly migrate. Invalid drafts save, deployment validates. Per-stat accessible block text, concise selected-part live announcement (name first).
- main.js: UI state, active friendly/target IDs, cursor, modal menus, keyboard lock, rendering, audio orchestration, encounter start/restart, action observer/report export. Do not put game balance logic here. Friendly cycling holds origin over consecutive cycle commands. A combatant shortcut temporarily positions the cursor for targeting. The next arrow-key step uses the commanded mech as its origin. Low cover permitted by engine sight/rankedTargets.
- presentation.js: pure phaseSummary, activationSummary, cinematicEvents, sequentialEvents, createPresenter, isModifierKey. Sequential events reconstruct per-step movement and nested reaction timing from structured actions, not by rerunning simulation. Cancellable generation token prevents stale sequence completion; presentation must not change gameplay.
- audio.js: Web Audio synthesized chassis/weapon/impact cues, independent effects/voice settings, browser speech synthesis with bounded timeout/cancel, optional voiceAssets event-key-to-relative-URL map. No WAV assets supplied. Do not presume all events have static keys yet.
- loadout-presets.js: Built-in Atlas and Viper presets shared by the garage and simulator. Each selection creates an independent loadout. Personal presets remain in the existing version 1 garage storage. New saves record their source mech and older entries remain usable without source metadata.
- preset-matrix.mjs: Builds the Cartesian product of maps and named squads. Overrides equipment by individual combatant ID so two Atlas or Viper slots can use different presets. Reads an optional garage JSON export.
- simulation.js and simulate.mjs: headless AI-vs-AI simulations, seed, scenario, loadout and strategy options, structured observer tracks attacks/damage/utility use. Invariants for Armor/AP/MP/RP/Energy, ammo, weight, positions, damage accounting. Tests use same engine; no DOM/AT coverage.
- engine.test.mjs: regression suite. .github/workflows/combat-tests.yml: CI. .nojekyll: static Pages.

Garage equipment option labels use the same proposed loadout and validation as the comparison and equip controls. Rebuild labels when ammo changes and preserve the selected candidate.

## Engine contracts
- createUnit/buildUnit/newGame construct independent game entities. weaponsFor and abilitiesFor return equipped definitions; instance IDs identify magazines/abilities. activeShield is ID or null, not numeric shield HP. currentResistance combines base resistances and active shield; effectiveResistance applies penetration. Aim bonus helper aimBonus. Mobility part data supplies stability and agility. Derive builds on deployment so stored loadouts acquire the new stats without migration. stanceBonus is shared by combat and UI.
- attackPreview(a,b,w,g) returns availability/reasons, cost, chance, baseChance (hit-or-cover-impact threshold), coverMiss, passiveEvasion, activeEvasion, damage, range/penalty, cover, blast, guidedRoute, resource requirements, effective resistance. resolveAction(g,a,action) validates and executes; structured return plus optional g.onAction diagnostic observer. Attack targets are living entities or squareTarget results. Legal AP/Energy/ammo consumption centralized.
- sightDetails reports blockers, low cover and corner geometry; sight true if no blockers; partialCover indicates low cover. rankedTargets/selectRankedTarget support optional team, exclude origin, sort by Manhattan distance then stable coordinates/ID.
- reachable returns legal positions/path/cost. Movement triggers eligible enemy overwatch per step; dead mover stops. Observer nested reaction may precede enclosing move event. Undo must not reverse reaction damage. AI choosePlan evaluates reachable firing positions, expected attack value, kill bonus, exposure, range/profile; retreatPlan after offense; aimCount, shieldChoice, utilityChoice, overwatchChoice, defensiveStanceChoice. The stance policy compares assessThreat estimates for Brace and Evade, including direct and intended splash threats. Headless simulation should mirror live enemy behavior.
- resetUnit regenerates Energy then pays shield upkeep and resets AP/MP/RP and temporary tactical states. No new resource pool. Movement history restores the stance on a valid undo. Movement threat projections clear active stances before reaction checks.
- Diagnostic export format 1: version, seed, scenario, dimensions/terrain, initial/final deployed unit snapshots, full chronological log, actions with before/after relevant units, chance/roll, path, damage, affected units, outcome. Keep backwards compatibility for analysis; no garage library contents/personal data. Current report has activeShield, not shield points.

## Accessibility contracts
User is visually impaired, uses NVDA on Windows and VoiceOver on iPhone. Text-first instructions; no visual-only cues. Every closing curly brace in newly written source should have a useful trailing comment naming the closed construct, where syntactically possible. Preserve naming, full wiring and stable IDs. Prefer native controls; stable square buttons across renders; aria-label on squares, visual children aria-hidden; narrow role=application cursorPad for keyboard mode; native dialog and focus restoration. Use explicit keyboard help and mobile buttons. Do not rely on screenshots alone.
- actionSpeech alert and cursorSpeech polite status are separated. Avoid duplicate long live announcements. Focus restoration and delayed announcement are coordinated. Detailed info remains independently readable.
- Enemy phase executes synchronously first, then asynchronous presentation from action records. Default Sequential Tactical. Escape skip is explicit; standalone Control/Shift/Alt/Insert and other modifier keys must not cancel. NVDA Control stops screen-reader speech; browser TTS is independent. Ordinary navigation and commands leave presentation running. Never claim skip cancels AI actions.
- Test focus mode shortcuts, browser conflicts (Ctrl+F/E), menu focus return, low cover speech, friendly current/max Energy, mobile double-tap. Browser speech availability and quality vary.

## Development and tests
Use Node 22+:
```sh
node --experimental-default-type=module engine.test.mjs
node --experimental-default-type=module simulate.mjs 100 scrap-yard 1
```
Run regression suite, syntax checks, representative seeded batches and custom equipment tests. Compare baseline and changed rules using same seeds/configurations; small sample win rates are not balance proof. Add persistent tests for new mechanics, including resource edge cases and both teams. If local clone or native Node unavailable, GitHub fetch plus equivalent JS harness may test pure modules; disclose that limitation. Do not claim CI or live browser verification unless actually performed. Check release import versions and HTML IDs. Commit to main, verify resulting files, provide launch URL with updated cache query. User may git pull origin main locally.
 
## Documentation maintenance contract
At start of new chat read these three docs, then inspect relevant current source. Each completed update must revise GAME_DESIGN.md for changed rules, ARCHITECTURE.md for changed contracts/controls/dependencies, ROADMAP.md for actual progress/tests/known issues, and README release summary/link if needed. Keep implemented versus proposal clearly distinguished. Record test failures and unverified behavior. Never mark future work complete based on intent alone. Use current repository rather than memory as source of truth.

Heavy Artillery (4–10 squares, two shoulders) and the Grenade Launcher (2–4 squares, one hand) use indirect fire. Shots and scatter can cross obstacles. Cover still affects blast damage from the impact square. Normal and Overwatch shots share trajectory rules. Line-of-sight navigation still reports actual sight.

A critical uses the upper portion of the original hit roll, normalized by final hit chance. This adds no RNG draw. Reports retain the hit roll and record the normalized critical roll, configured conditional chance, and critical result.

choosePlan can reload an empty weapon while another is usable when the current firing estimate is preserved and the reloaded weapon improves the next turn estimate. Both estimates use current positions, ammo, Energy and AP. Pass proactiveReload: false for the 0.27 reload policy.


## Fog of war

A scenario can opt into fog with sensor and observation ranges and a scout waypoint. The engine records each team's live contacts and last known positions. It updates contacts before reactions on each movement step and after attacks. The UI and AI use the squad's known game view for previews and planning. Actual movement checks occupancy and actual explosions resolve against all units. The player feed receives observations from the engine in event order. Diagnostic action snapshots retain the full state. The browser holds both views because combat runs locally.

Combat sound cues use structured attack outcomes. The fog observation feed carries only observable outcomes, while the diagnostic log retains full action details. Cursor Overwatch predictions use the player knowledge view and the same path as movement previews.

Version 0.30.3 adds N in battlefield keyboard mode for Scan nearby terrain. Enemy narration continues during ordinary navigation and ends on explicit skip, a new enemy phase, mission restart or exit, or disabling the assistant voice.

Contact history stores the highest intelligence tier acquired and the last observed position. Knowledge filters govern targeting and public UI text, while the engine and diagnostic export retain full combat state. Manual battles and headless simulation expire radar jams at the same team-phase boundary.

The shared manual-fire handler previews friendly blast risk using the player knowledge view. It uses the engine blast and scatter geometry before resolving the action, then waits for the accessible confirmation dialog only when a friendly could take damage.

## Movement planning

engine.js snapshots both squads’ fog maps per friendly command. Check each path step for friendly intelligence gains. Use lockMovement for irreversible events. undoMovement restores the saved maps without replaying observations. firingPlan uses knownGame, reachable, attackPreview and friendlyFireRisk with the projected shooter replacing its starting position. main.js exposes the result through P and a native button. Run node --test *.test.mjs on Node 24. The First Contact round five regression lives in fog.test.mjs.

## 0.33.0 melee

equipment.js defines melee parts and a separate intrinsic bodySlam. Use engine.weaponsFor for mounted equipment and attacksFor for attack selection, threat assessment, diagnostics and simulation. The melee flag restricts overwatch and drives presentation. Shared attackPreview and resolveAction handle range, costs and mitigation. Pure melee AI routes to reachable neighbors of known enemies. Body Slam is the AI fallback. Close Quarters uses fixed Brawler loadouts and the same roster composition as other maps.

main.js initializes voiceSettings from the Assistant speech rate select and saves changes independently of garage data. The presenter waits for speech completion.

Aim uses aimWeapon and aimTarget on each unit. attackPreview computes applicable levels, public estimates and actual odds. chanceText formats both P and menu forecasts. clearAim resets all three fields. Movement undo restores the binding. The engine replaces stances atomically. main.js asks for confirmation before a player replaces an active stance.


## 0.34.1 — Monochrome battlefield

style.css sizes desktop tracks using the row and column counts set by main.js. The corner Menu and narrow-screen placeholder share the same grid position. Focus on the keyboard proxy restores the board. Mission controls follow the grid in document order.


## 0.34.2 — Battlefield overlays

main.js uses reachable destinations and single-step movementThreat previews on the squad knowledge view. The cursor wash and movement border use separate pointer-transparent layers. The G shortcut is scoped to squares and cursorPad. Display preferences are independent of game state.
