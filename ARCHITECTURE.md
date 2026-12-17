# Tactical Mech Sandbox — architecture and developer handoff
Prototype 0.36.1, reviewed against source on December 17, 2026. GitHub main is canonical. See README.md for the live link and AGENTS.md for development policy.

## Runtime and module boundaries
Static HTML/CSS and native ES modules, no bundler or backend. GitHub Pages serves the client and recorded assets. See [PROJECT_MAP.md](PROJECT_MAP.md) for targeted file/function/test routing.
- `equipment.js` owns catalog and derived build values; `scenarios.js` owns 19 map definitions, squad composition and spawn validation. `garage.js` owns local drafts, named saves, previews and deployment checks. Garage key: tactical-mech-sandbox.garage.v1; IDs/schema must remain compatible or explicitly migrate. Mission instances are independent of saved drafts.
- `engine.js` owns deterministic state, rules, action resolution, fog and AI. No DOM or playback dependence. `simulation.js` exercises the same engine, with resource/position/damage invariants; `simulate.mjs` and `preset-matrix.mjs` are seeded CLI tools.
- `main.js` orchestrates UI, command/cursor state, audio, observers and exports, without duplicating balance logic. `index.html` provides accessible native controls; `style.css` owns responsive layout and visual overlays. Match DOM IDs between source/markup, and avoid reliance on visual styling for accessibility.
- `presentation.js` turns structured outcomes into effects, short narration and ordered events; never reruns combat. `audio.js` owns Web Audio, sample loading/synthesis, effect ducking and browser TTS. `sound-samples.js` maps event keys to MP3 filenames. `pilot-radio.js` owns voice assignment, candidate selection, priority, timing, queue, playback and radio diagnostics. Preserve these boundaries.
- `loadout-presets.js` defines reusable Atlas/Viper presets, independent copies per slot; personal saves remain compatible with v1 garage storage and older entries without source metadata. `preset-matrix.mjs` accepts optional garage JSON and compares same seeds for named squads.
- Browser localStorage stores garage, radio and display/speech preferences; battle reports are session-local. No server or multiplayer implementation.

Garage equipment labels, comparisons and equip controls use the same proposed loadout and validation. Rebuild labels when ammo changes and preserve the selected candidate.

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
- Enemy phase executes synchronously first, then asynchronous presentation from action records. Default Sequential Tactical. Escape skip is explicit; standalone Control/Shift/Alt/Insert and other modifier keys must not cancel. NVDA Control stops screen-reader speech; browser TTS is independent. Ordinary navigation leaves presentation running; a newly committed action takes precedence and stops the prior phase presentation. Never claim skip cancels AI actions.
- Test focus mode shortcuts, browser conflicts (Ctrl+F/E), menu focus return, low cover speech, friendly current/max Energy, mobile double-tap. Browser speech availability and quality vary.

## Development and tests
See AGENTS.md for context-loading, implementation and release requirements; PROJECT_MAP.md for current commands and CI coverage. Tests use same engine as browser. Add persistent regression coverage for new behavior, including resource edge cases and both teams. Do not claim CI or live browser verification without running it. Compare balance with matching seeds and configurations; small samples are not balance proof.

## Attack and route details
Indirect fire crosses obstacles; blast cover applies from impact. Critical rolls are derived from the upper portion of the existing normalized hit roll; no extra combat RNG draw. Reports retain normalized critical roll, conditional chance and result.
- AI proactive reload preserves immediate firing estimate and improves next-turn firing estimate; pass proactiveReload: false for prior policy.
- noticesOverwatch hashes seed, round and unit ID, without advancing RNG. tacticalRoutes scores alternative paths by expected damage (including criticals), remaining HP, role, overlapping watchers and movement cost. A healthy defender can screen a later-acting weaker ally; threat counted once per watcher. movementRoute validates supplied routes against current knowledge and actual execution validates actual occupancy/reactions. Headless and live AI share these functions.

## Fog of war

A scenario can opt into fog with sensor and observation ranges and a scout waypoint. The engine records each team's live contacts and last known positions. It updates contacts before reactions on each movement step and after attacks. The UI and AI use the squad's known game view for previews and planning. Actual movement checks occupancy and actual explosions resolve against all units. The player feed receives observations from the engine in event order. Diagnostic action snapshots retain the full state. The browser holds both views because combat runs locally.

Combat sound cues use structured attack outcomes. The fog observation feed carries only observable outcomes, while the diagnostic log retains full action details. Cursor Overwatch predictions use the player knowledge view and the same path as movement previews.

N scans nearby terrain in battlefield keyboard mode; presentation follows the cancellation contract above. Disabling assistant voice cancels speech, not necessarily the entire effect/radio sequence.

Contact history stores the highest intelligence tier acquired and the last observed position. Knowledge filters govern targeting and public UI text, while the engine and diagnostic export retain full combat state. Manual battles and headless simulation expire radar jams at the same team-phase boundary.

The shared manual-fire handler previews friendly blast risk using the player knowledge view. It uses the engine blast and scatter geometry before resolving the action, then waits for the accessible confirmation dialog only when a friendly could take damage.

## Movement planning

engine.js snapshots both squads’ fog maps per friendly command. Check each path step for friendly intelligence gains. Use lockMovement for irreversible events. undoMovement restores the saved maps without replaying observations. firingPlan uses knownGame, reachable, attackPreview and friendlyFireRisk with the projected shooter replacing its starting position. main.js exposes the result through P and a native button. Run the relevant regression suites (see PROJECT_MAP.md). The First Contact round five regression lives in fog.test.mjs.

## Melee and aim

equipment.js defines melee parts and a separate intrinsic bodySlam. Use engine.weaponsFor for mounted equipment and attacksFor for attack selection, threat assessment, diagnostics and simulation. The melee flag restricts overwatch and drives presentation. Shared attackPreview and resolveAction handle range, costs and mitigation. Pure melee AI routes to reachable neighbors of known enemies. Body Slam is the AI fallback. Close Quarters uses fixed Brawler loadouts and the same roster composition as other maps.

main.js initializes voiceSettings from the Assistant speech rate select and saves changes independently of garage data. The presenter waits for speech completion.

Aim uses aimWeapon and aimTarget on each unit. attackPreview computes applicable levels, public estimates and actual odds. chanceText formats both P and menu forecasts. clearAim resets all three fields. Movement undo restores the binding. The engine replaces stances atomically. main.js asks for confirmation before a player replaces an active stance.


## Rendering and controls
style.css sizes desktop tracks using row/column counts set by main.js. Menu occupies the board corner; narrow-screen controls follow the grid. main.js uses reachable destinations and single-step movementThreat previews on the squad knowledge view. Cursor wash and movement border are pointer-transparent layers; G is scoped to squares and cursorPad. Board display preferences are independent of game state.

## Audio and presentation contracts
- audio.js initializes Web Audio on trusted interaction; preloads and decodes mapped local MP3 samples, falls back to synthesized effects when samples are absent/unavailable. Destruction cue is synthesized independently of weapon impact. Protected whistle/impact/breakup cue durations come from cueSeconds; do not truncate important cues merely to accelerate phases.
- presentation.js attackSounds returns ordered cue keys from outcome, not freeform logs. cueGain applies .6^blastDistance to blast/artillery impact only. compactEvents groups public observations in order; sequentialEvents reconstructs movement steps and interleaves nested reactions. createPresenter uses generation-token cancellation and awaits protected cues, radio transmissions, then narration.
- main.js beginReport installs g.onAction and g.onIntel, assigns actionNumber, groups player movement/reactions, and snapshots attack-time unit state for enemy presentation; transmit routes individual attack events to radio. In fog match only public reported attacks and use confirmedHits/confirmedMiss. Killing a visible target can remove its contact before presentation; retain confirmed outcome and pre/post HP. Never expose hidden damage through sound or voice selection.
- pilot-radio.js callout derives candidate speaker, priority, chance and phrase keys; assignPilots assigns friendly voices. Selection is debounced. submit sorts choices, scores probability using Math.random (presentation only), queues important calls and skips routine conflicts. settle waits on protected speech, stop cancels queued/pending/active work, and reset assigns fresh battle roster and records. Candidate priority/probability is not a guarantee of playback.
- Active manifest pilots/index351.json maps each pilot and key to [pack path, offset, size] variants. Packs contain complete mono Ogg Vorbis slices, including squelch. Fetch on demand, cache at most 8 compressed packs, decode selected slice. Keep older index separate. Do not bulk-read binary audio for ordinary code tasks.
- Settings: tm.radio, tm.radio.results, tm.radio.volume (default 55). Radio uses a separate gain from effects; duckEffects scales effects master to 35% during a transmission, restoring configured level afterward. radioContext denies radio during browser narration. Playback is gated by mute, visibility, available context/voice and timing; explicit skip cancels remaining presentation. Speech availability differs across browsers.
- Debug through exported radio rows: round, actionNumber, trigger, speaker, pilot, priority, probability, roll, selected line/clip, status and reason. A row can be pending/skipped/playing/completed/interrupted. Null means stage not reached. Web Audio node start/end is not proof of audible output. Export again after playback to obtain final statuses. Use structured action records and radio trace together; preserve format 1 compatibility.
