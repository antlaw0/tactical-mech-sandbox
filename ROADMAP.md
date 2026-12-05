# Tactical Mech Sandbox — roadmap and status
Last updated December 5, 2026. Current version 0.25.3. Next development milestone 0.26. See GAME_DESIGN.md and ARCHITECTURE.md.

## Completed milestones
- 0.14–0.18: equipment-derived builds, resources, range/LOS, splash, garage, threat assessment, movement undo, scenario architecture, expanded catalog, diagnostic JSON.
- 0.19: Aim and fixed 20% Brace.
- 0.20–0.20.1: overwatch/RP, guided flight, reaction/resource reliability.
- 0.21–0.21.1: finite repair/capacitor utilities, original ablative shield (superseded), accessible part descriptions.
- 0.22: 17 maps, configurable 1–5 combatants each side, repeated templates, current Atlas/Viper loadouts usable on either team.
- 0.23–0.23.1: independent enemy-phase audio, Sequential Tactical now default and explicitly accepted by user. Cinematic too quick/insufficient detail; retain optional. WAV assets deferred.
- 0.24: meaningful resistance/vulnerability specialization, siege cannon 55 damage/60% penetration. 16 regression groups, 80 seeded battles without timeouts.
- 0.25: weapon-specific accuracy, 95% cap, diminishing Aim, improved AI marginal aiming. Replaced shield points entirely with persistent resistance-based energy shields and passive physical shields. 64 parts. 16 regression groups; 80 seeded battles (standard hit rate about 72%, shield build about 74%; heavily defensive Atlas with only autocannon lost all 40 shield-build battles, not isolated shield balance proof).
- 0.25.1–0.25.2: nearest and LOS/all distance-ranked enemy and friendly navigation, low cover included in LOS cycles, reverse cycling, spoken evaluation; 18 regression groups passed on latest engine change.
- 0.25.3: friendly current/max Energy in navigation and tactical/full square labels; standalone modifier keys no longer cancel enemy presentation. Modifier filtering, sequence continuity and main syntax checked in JS harness. No combat balance changes. Actual NVDA verification pending.

## Next: 0.26 Stability, Agility and Evade
User wants lightweight mechs to avoid damage and heavy mechs to absorb it, rather than all mechs using identical Brace. Design and implement equipment-derived Stability and Agility, passive evasion tied to mobility and possibly weight utilization, variable Brace effectiveness, active Evade stance and AI choice between them. Keep same combat rules for both teams. Surface in garage, target evaluation, action previews, threat assessment, battle reports and audio. Add keyboard/menu/mobile controls and update F1.
Provisional starting proposal, NOT approved final numbers: scout legs Brace 10%/Evade 30 percentage points, hover 10%/35, standard 20%/20, quad 25%/15, heavy 30%/10, treads 40%/5. Two AP each, mutually exclusive stances, movement/attack cancels, own reset expiry. Need determine stacking, passive evasion caps, interactions with aim/overwatch/shield, splash versus evasion, exact order of operations and AI expected mitigation. No additional resource number. Avoid excessive miss rates or near immunity. Test balanced and specialized builds across close and long ranges.

## 0.27 Critical hits
Pending. Proposed weapon-specific conditional-on-hit critical chance and multiplier, e.g. pistol/MG/laser 5% x1.5, autocannon/siege 10% x1.5, sniper/railgun 15% x1.75. Proposed direct-hit-only criticals for explosives, not entire blast. Not finalized. Determine resistance/brace interaction, RNG determinism, damage preview and AI expected value, report critical roll and audio. Potential precision equipment bonuses.

## 0.28 Balance and quality
Controlled simulations, repeated seeds, compare same loadouts and scenarios before/after, mixed weapons, armor types, energy budgets, ammo exhaustion, shield stacking and stance choices. Repair module currently 20 Armor, two uses, 3 AP/15 Energy; earlier proposal reduce to 15 and consider duplicate limits, not yet approved/implemented. Earlier proposed shield charge limits obsolete after redesign. Shield upkeep/activation and passive shield stats provisional. Improve AI reload, energy and utility planning, tactical target priorities. Possible target designator, ECM, EMP, energy transfer, shield projection after core stable.

## Future, not committed to implementation
- Prerecorded WAV robotic dialogue and sound effects, optional substitution into existing audio event system. User can supply assets. Preserve successful Sequential Tactical pacing; no external paid service required. Establish asset naming/event keys, duration/volume, browser loading and fallback.
- Alternative initiative: CTB or alternating activations may reduce focus fire but fundamentally affects AP/Energy/overwatch/status durations and multiplayer. Not selected. Preserve team phases until deliberate design decision.
- End-turn/scan keyboard shortcuts (suggested, not assigned), phase summary shortcut, additional accessibility refinements.
- Destructible fortifications, objectives beyond elimination, advanced mobility, sensors/EW, squad building, persistent campaign/economy and asynchronous multiplayer. No backend yet.

## Known limitations and verification backlog
- Live browser/NVDA/VoiceOver behavior not independently validated by automated tests. User confirmed Sequential Tactical and successful 0.25.2 playtest. Test modifier-only presses during sequential playback in 0.25.3; browser speech may behave differently from NVDA.
- Friendly current/max Energy newly announced; verify F/Alt+F/Ctrl+F and arrow cursor in tactical/full detail. Ctrl+F/E can conflict with browser outside battlefield mode.
- Re-check complete UI startup and all DOM IDs after changes; syntax tests alone cannot catch missing IDs/undefined variables. Prior context flagged a possible garage refreshDeployment variable issue; inspect current source before treating as real bug. User successful playtest indicates no universal startup blocker.
- Headless harness and regression tests do not establish actual browser playback or balance. Native CI status not verified for latest release. Some older tests were replaced when shield points were removed; retain and expand coverage for finite repair, capacitor, actual damage under active shields, AI shield decisions and catalog descriptions.
- Threat estimates approximate, do not fully model scatter/coordinated attacks. AI heuristics not optimal. Guided blast/route edge cases and reaction API validation may merit later review; not confirmed current defects.
- Sequential presentation may still include legacy shield-point wording in old event code; inspect and remove stale logic where appropriate, never restore shield points. Active shield announcements should distinguish toggles and upkeep shutdown; current report snapshots may not explicitly log reset transitions.
- Latest battle report user stated victory, previous assistant described both surviving and Titan completed enemy phase; raw report should be reopened for exact statistics before using them as verified historical evidence. Do not infer gameplay interruption from skipped audio alone.

## New chat handoff
Read GAME_DESIGN.md, ARCHITECTURE.md, ROADMAP.md, and current source relevant to next milestone. Continue directly on main using GitHub tools. Implement and test 0.26 next unless user prioritizes another task. Update these documents and README with every substantive release; note exact tests, limitations and decisions. User prefers screen-reader-friendly plain text and code closing-brace comments.
