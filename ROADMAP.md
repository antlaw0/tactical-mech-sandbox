# Tactical Mech Sandbox — status and roadmap

Updated December 20, 2026; runtime 0.38.12. Current rules and implementation: [GAME_DESIGN.md](GAME_DESIGN.md), [ARCHITECTURE.md](ARCHITECTURE.md). Historical milestones, experiments and prior verification notes: [CHANGELOG.md](CHANGELOG.md).

## Implemented current state
- Equipment-derived builds, garage/presets, resources, physical cover, Aim/Brace/Evade/Overwatch, melee/Body Slam, utilities, ongoing resistance shields, critical hits, friendly-fire confirmation, movement planning and conditional undo.
- 19 configurable maps, up to 5 combatants per team; First Contact has fog, contacts, scan/masking/jam. Seeded AI, configurable enemy tactical intelligence and role-aware known-overwatch route scoring.
- Accessible controls, full-window high-contrast battlefield, optional grid labels/blinking cursor, reachable/overwatch overlays, separate assistant narration and local sound effects. Per-step chassis audio, distance-scaled blast impact and separate destruction cue.
- 1,056 prerecorded pilot clips for six voices, priority/probability logic, fog-confirmed results, ordered attack reports, independent radio settings and effect ducking, radio diagnostic export. Always announce pilot hits/misses is on by default; actual playback remains conditional.
- First strategic campaign slice: local company save, seeded three-tier job board, controlled time and payroll, existing tactical handoff, idempotent mission accounting, persistent armor and shop/spares. Mission tables and accessible detail dialogs (0.37.6) and the tabbed strategic workspace (0.37.7) are implemented; 0.38.0 adds three linked main missions, one optional demolition mission, placeholder factions and strategic-first launch. 0.38.1 adds rated pilot recruitment, assignment, dynamic payroll, five-pair deployment and complete mech procurement. 0.38.2 adds the developer-only strategic console for local QA (not a release gate). 0.38.3 adds accessible player-controlled pilot callsign and hull renaming (small usability improvement, not a release gate). 0.38.4 expands Company with accessible financial reports, categorized ledger migration and full transaction history. 0.38.5 prioritizes current-day cash flow, sources, time remaining and next-payroll cash projection in Company Overview. 0.38.7 adds gross mission reward per hour, payroll deadline warnings and historical daily averages/comparisons. Pause finance expansion to playtest strategic risk/reward before adding deeper accounting. Briefing imagery remains future content. 0.38.8 adds optional R&D, rated scientists, four research projects, simulated-clock advancement, persistent unlocks, prototype equipment and research financial integration. 0.38.9 corrects staffing to anonymous scientist and engineer headcounts, optional named specialists, exclusive chief assignments and leadership-modified productivity. 0.38.10 adds visible minimum workforce and technology prerequisites with paid-work preservation on staffing shortages. 0.38.11 ships a single funded manufacturing batch, concurrent research and manufacturing, per-unit deliveries, and ledger reporting. 0.38.12 enables minute-accurate research/production, forecasts, time controls and compatible saves without expanding the simulation. 0.38.13 adds the optional three-facility base slice, direct worker staffing, prorated passive income and R&D bonuses. Next playtest and balance the contract-to-refit and recurring-income progression; do not add geography, security or base defense yet. See STRATEGIC_DESIGN.md sections 11–19.
- Headless simulation, regression suites and CI exist; 0.37.0 engine/browser CI passed; see CHANGELOG.md for the reported live voice test. CI now includes pilot-radio.test.mjs (0.37.1); 0.37.1 engine and browser jobs passed; 0.37.2 engine and browser CI passed; verify 0.37.3 CI and live audio.

## Release-first priority policy (December 18, 2026)

Anthony's prime directive: ship a working, accessible and enjoyable game; avoid scope creep. Long-term design is a backlog, not a checklist for release. The following is a recommended relative ranking, not approved numerical requirements or a promise of release dates. Reassess after playtests.

### Release gates and ranked backlog

**Closed tactical beta (first playable release):** existing combat, garage/presets, curated scenario selection, keyboard/touch/AT-compatible gameplay, audio/telemetry, reliable mission completion/restart, feedback/reporting and documented controls. Test real desktop/mobile accessibility and fix blocking defects, state corruption and major balance problems. Existing typed and voice commands are valuable; continue testing them, but do not demand compound speech, expanded weapon schemas, procedural maps or campaign features before beta. No new content quota implied.

**First campaign milestone (implemented in 0.37.4; playtest and CI verification pending):** accept contract → launch an existing battle → return authoritative result → apply reward once → purchase/equip part → save/resume → repeat. No completed research tree, recruitment simulator or procedural generator prerequisite. Use a few curated missions, existing catalog and placeholders/fixture outcomes while developing. Integrate a single real battle before adding deeper strategic systems (move S3 handoff ahead of S2 depth).

Relative priority (value/complexity/scope risk are qualitative; implementation dependencies still apply):

| Rank | Addition or work | Gameplay value / necessity | Complexity / scope risk | Release recommendation |
|---|---|---|---|---|
| 1 | Stabilize existing combat, access, audio, saves/restart and balance | Very high / essential | Medium / low if focused | Closed beta gate |
| 2 | Minimal strategic shell, mission handoff, result settlement and save/load | Very high / essential for campaign | Medium-high / medium | First campaign slice, not tactical beta |
| 3 | Contract rewards, credits, simple shop and owned equipment | Very high / core progression | Medium / medium | First campaign slice |
| 4 | Curated contract rotation, text briefing and debriefing | High / core context | Low-medium / low | Reuse existing maps and elimination |
| 5 | Pilot recruitment, skills and assignments; ready-made mech procurement | Very high / removes two-mech squad barrier | Medium-high / medium-high | Implemented in 0.38.1; playtest and verify; not tactical beta |
| 6 | TCI 4A common command aliases | High convenience / not blocking | Low-medium / low | Small follow-up when useful; no broad grammar rewrite |
| 7 | Simple faction standings, unlocks and discounts | High / distinctive strategic choices | Medium / medium | After core loop; start with small configurable deltas |
| 8 | A few additional objective types with authored maps | High / replay variety | Medium-high / medium-high | One proven objective at a time after loop |
| 9 | Stock voiced briefings and generic positive/negative pilot acknowledgments | Medium-high / immersion | Low-medium for limited clips / medium | Reuse audio; no coordinate/model-specific recording |
| 10 | Minimal research unlocks and manufacturing | High / useful progression depth | Medium-high / high if broad | Post-core loop; one project/blueprint path first |
| 11 | Special authored boss/rival-pilot encounters | Medium-high / memorable content | Medium / medium | One encounter using existing rules/audio |
| 12 | TCI 4B category/instance resolution and 4C clarification | Medium-high as equipment diversity grows / conditional | Medium-high / high | Implement only minimal identity needed by owned inventory first; broaden when ambiguity is frequent |
| 13 | Seeded procedural map generation | High long-term replay / not essential | High / high | Defer; curated/generated-by-hand maps until variety is bottleneck |
| 14 | Specialist recruitment, executive staffing and department throughput | Medium-high / adds strategic depth | High / high | Defer; validate pilot/squad loop and simple R&D before deep personnel simulation |
| 15 | Randomized loot affixes, large tech trees, deep faction economy/diplomacy | Potentially high / not required | High / very high | Post-release; prove demand and balance first |
| 16 | Configurable wake phrase, aliases and compound spoken orders | Medium / convenience | Medium-high / high | Defer until single-order workflow reveals concrete need |
| 17 | Major tactical rules: deployables, flight, forced movement, terrain destruction, hazard spread, new initiative | Variable / not required | High / very high | One isolated experiment only after beta; no package deal |
| 18 | Persistent multiplayer and expansive branching narrative/campaign simulation | Long-term potential / not required | Very high / very high | Separate later roadmap |

Scope guard: no AI-assisted development task should automatically include every dependent future feature. If a feature requires touching several systems (engine, UI, audio, equipment, saves, missions), reduce it to a useful slice; if there is no useful smaller slice, defer. Add a mechanic only when it changes a meaningful repeated decision or fixes a real barrier. Avoid building content pipelines or refactoring because future features might need them. Preserve standalone tactical mode and the existing successful voice experience.

## Approved next campaign usability slice (December 21, 2026)

[Echo Protocol title screen, in-game menu and multiple saved campaigns](CAMPAIGN_MENU_DESIGN.md) — 0.39.0 implementation candidate, CI verification pending. High-value next slice; menu UI is low complexity, while scoped storage, migration, recovery and regression testing require moderate care. Preserve the existing company, settings, sandbox and mission settlement rules. Include named saves, recovery/autosave and pre-mission checkpoints, accessible campaign management, import/export and a static original placeholder title graphic. Exact mid-battle serialization remains conditional; cloud accounts, multiplayer and animated title screens are deferred. Original title artwork and initial strategic snapshot management included; exact combat serialization deferred.

## Next priorities
1. Continue 0.37.3 live playtests (Anthony reported native voice commands working December 18), particularly radio, lethal artillery, critical/kill/miss outcomes, fog, friendly losses, skipped or muted lines and actual audibility. Preserve the successful sequential pacing. Review recent logs before changing probabilities.
2. Further balance testing using identical seeds and builds; compare AI routing, roles and overwatch exposure, mixed squads, melee approach, energy, repair and utility choices. Repair reduction to 15 remains unapproved; current 20 Armor, two uses, 3 AP/15 Energy.
3. Improve AI-assisted development efficiency: targeted context via AGENTS.md and PROJECT_MAP.md, keep docs current, prefer targeted tests before broader regression. Radio tests now included in CI; consider categorized diagnostic export (not yet implemented).
4. Test Phase 4A, narrow weapon clarification, 4D dedicated command radio and new contact reports live; prioritize broader clarification or equipment identity only after feedback. Review module boundaries incrementally when features justify it; do not refactor solely based on file length.

## Parallel strategic layer — first slice implemented

See [STRATEGIC_DESIGN.md](STRATEGIC_DESIGN.md) for campaign management, scientists/engineers and personnel ratings, research and manufacturing, credits/shops/inventory, faction standing and contracts, procedural versus authored missions, briefing audio, autonomous enemies and special voiced rivals. Develop independently with simulated mission outcomes and a versioned mission launch/result handoff before integrating; the tactical sandbox and TCI Phase 4 remain separate workstreams. S0/S1 and the narrow S3 integration are implemented in 0.37.4; validate the loop before expanding. Authored main/special contracts are implemented in 0.38.0. Anthony's Blackout playtest found the two-mech starting squad inadequate for that challenge. **Implemented next strategic slice (0.38.1):** [pilot recruitment, assignments, skill ratings and complete mech procurement](STRATEGIC_DESIGN.md#13-approved-next-campaign-slice--pilot-recruitment-assignments-and-mech-procurement-december-19-2026). The three-to-five-mech path and migration are implemented; verify actual accessibility, affordability and Blackout balance with expanded squads. Minimal research is implemented in 0.38.8; 0.38.9 aligns the department model with the confirmed two-tier personnel design. 0.38.10 enforces project prerequisites without introducing allocation or parallel project queues. 0.38.11 completes the first ceramic armor manufacturing path. Next validate and balance the full loop rather than expanding strategic simulation. Other executive positions, pilot progression and faction-based hiring remain deferred. No tactical beta gate is added.

## Future, not committed to implementation

- Forced movement and collision rules. Consider mass, stability equipment and Brace for knockback resistance or immunity. Explore pushing a hostile into allied overwatch, hazards or traps. No displacement mechanic currently documented.
- Extend existing tiered radar and scans to objects and additional properties. Preserve contact/identification/analysis boundaries in all public output; exact object-scan tiers remain open.
- Expand prerecorded pilot dialogue and effects when needed; use existing active manifest and protected cue/priority contracts. Additional stock critical/victory lines are planned, not assumed integrated. Preserve optional fallback and sequential pacing.
- Alternative initiative: CTB or alternating activations may reduce focus fire but fundamentally affects AP/Energy/overwatch/status durations and multiplayer. Not selected. Preserve team phases until deliberate design decision.
- End-turn and phase-summary keyboard shortcuts (suggested, not assigned); N already scans nearby terrain, additional accessibility refinements.
- Destructible fortifications, objectives beyond elimination, advanced mobility, sensors/EW, squad building and asynchronous multiplayer. Persistent campaign/economy is tracked in STRATEGIC_DESIGN.md. No backend yet.

### Tactical expansion proposals, December 13, 2026

These are design candidates. The sequence and starting values below are playtest recommendations. Introduce one decision at a time and compare against the same scenario without it.

#### 1. Dash and mobility parts

Try spending 2 AP once per mech per friendly or enemy phase to add temporary MP until that phase ends. This competes directly with Brace or Evade. Use ordinary movement one square at a time, including overwatch, detection, stance and Aim rules. Buying MP alone should not count as moving. Preview the cost, new reach and AP remaining. Keep undo and refunds consistent with information revealed and reactions triggered.

- Heavy or standard treads grant 1 extra square. Heavy variants favor load capacity and armor.
- Standard bipeds grant 2. Lightweight bipeds could grant 3 or 4 in exchange for lower load capacity or protection.
- Quadrupeds and hexapods grant 3. Start hover at 3 and compare 4 later. Wheels favor speed over tread capacity. Tune their bonus separately.
- Later, test a back-mounted booster consuming AP and Energy for a larger burst. Try an existing shoulder mount first. Decide whether it replaces or stacks with Dash before testing both together.

Replay a Brawler approach across an overwatched lane. Compare turns to first melee opportunity, AP left to attack, and exposure. Also test a fast ranged unit retreating each round. Revisit bonuses if the fastest builds can indefinitely avoid contact or Dash becomes automatic.

#### 2. Destructible terrain and mission objects

Start with one breachable wall and one supply crate using the same object HP rules. Allow deliberate targeting and incidental damage, including splash. Give objects individual durability. Resolve cover for the current impact before removing destroyed cover, then refresh paths, sight lines, scans, forecasts and AI choices. Announce newly opened coordinates.

Test a shortcut versus a detour, then defend or destroy designated crates. Make objective status and collateral risk available before commitment. Keep permanent terrain distinguishable by inspection. Check that destroying the objective resolves the mission correctly even during an enemy action.

#### 3. Hazards and area denial

Start with manually placed fire with a fixed duration. Try damage on entry and when ending a phase on fire, capped at one damage event per unit per burning square per phase. Preview known danger along the route and announce expiry on inspection. Compare crossing fire with taking a safe detour.

Later add intentional ignition via flamethrowers or incendiary attacks and accidental ignition of selected objects. Defer spreading fire. Consider water as a movement penalty or damaging terrain, then traps and mines with detection and disclosure rules consistent with First Contact. Test forced movement into hazards when displacement exists.

#### 4. Deployable allies

- Begin with one stationary autonomous turret per deployer. Test placement, activation timing, AI targeting and enemy-phase audio length before adding mobile allies.
- Independent mini-mechs use regular unit rules with lighter armor and lower damage. Give them their own AI activations. Test optional player control for reconnaissance.
- Attached flying drones share the owner's square and follow automatically. Try one follow-up attack or repair per round, with no recursive triggers. Decide how enemies can disable them and what happens when the owner falls.

Compare the cost of deployment with the extra actions gained over a mission. Track time between player decisions and whether players can identify which ally acted. Offer concise results with details on demand.

#### 5. Flight feasibility

Prefer the existing mobility slot for rotor lift or jet propulsion, leaving some builds grounded. Explore dual ground and air modes for hover separately. Keep ordinary hover grounded during initial Dash tests. Defer a dedicated flight slot.

Prototype two states with no altitude levels. Airborne units cross obstacles and see farther. Test greater exposure through loss of terrain cover before adding any airborne evasion bonus. Distinguish detection range from attack range. Charge substantial Energy each round and force grounding on depletion. Define a legal fallback landing when above blocked or occupied terrain before enabling flight. Announce endurance and landing risk before movement.

Compare flight against a ground-only breach mission. Defer or restrict it if it routinely bypasses the central objective, negates ground hazards, or makes routes difficult to follow by ear.

#### Review after each prototype

Keep a mechanic when it changes a recurring decision and players can predict the consequence from spoken feedback. Check AI use, accessible inspection, hidden information, undo, and phase duration. Keep advanced systems scenario- or equipment-specific where possible.


## Tactical Command Interface roadmap
- Phase 1 implemented in 0.36.6: registry, shared dispatch, collapsed native command controls, accessible Settings and Help, persistent single-key and square detail preferences.
- Phase 2 implemented in 0.36.7: native typed/dictated console, deterministic exact name and coordinate resolution, shared dispatch and confirmation paths. In 0.36.9 the command line is pinned beneath desktop telemetry, shared with mobile Commands/Log, with command history and contextual help. Advanced contextual utilities and square-target attacks still use native menus.
- Phase 3 implemented in 0.37.0: optional active hold/toggle recognition and passive wake phrase, shared validated dispatch, browser support/permission fallback, device-local enable/mode preferences (0.37.3), explicit activation per battle, lifecycle and speech/modal guards. Anthony reported a successful native voice playtest on December 18, 2026; exact browser, modes and AT coverage were not specified.
- Phase 4 (proposed, December 18): contextual tactical communications, in this order:
  1. 4A — Implemented in 0.37.1: expanded deterministic command vocabulary, unit–action–target shorthand and current/max AP, shared by typed/dictated/native voice input.
  2. 4B — Plan database-driven weapon categories, subtypes, damage types, models, mount/slot and unique instances; allow many model variants and eventual randomized loot without hardcoded aliases. Design migration before changing saves or engine data.
  3. 4C — Narrow weapon clarification implemented in 0.37.1: name, mount or number reply, history/edit and cancel; precise telemetry; dedicated stock clarification audio added in 0.37.2. Broader incomplete/ambiguous unit and target clarification remains proposed.
  4. 4D — Implemented in 0.37.2: 240 additional prerecorded command-response clips across six pilots. Validated orders, clarification, misunderstood/rejected orders and explicit cancellation receive contextual audio; precise details remain in telemetry. Real audibility and pacing need live playtest.
  5. 4E — Compound orders with individual validation and defined stop/confirmation behavior.
- Configurable wake phrase, push-to-talk binding, callsign aliases and acknowledgment settings are further proposals. Detailed contracts, examples and open decisions: [ARCHITECTURE.md, Phase 4](ARCHITECTURE.md#phase-4-design-direction--proposed-not-implemented).
- Verify real NVDA, VoiceOver and external speech-input navigation before claiming accessibility conformance; test active hold, active toggle and passive recognition individually on supported devices.

## Combat telemetry roadmap
- Phase 1: persistent desktop terminal and categorized public messages implemented in 0.36.5.
- Phase 2: mobile compact/expandable feed. Phase 3: cue synchronization, optional filters, verbosity and battlefield highlights. These remain proposals, not implemented features.

## Current verification backlog
- Manual NVDA/VoiceOver tests: controls/focus restoration, modifier-only keypresses, ordinary navigation during narration, friendly AP/MP/Energy, overlay accessible names, native dialog confirmation and mobile gestures; verify 0.36.3 VoiceOver on real iOS: persistent map through all eight panels, toolbar discoverability, zoom/pan, cursor-follow, Expand/Restore, action dialog bounds and focus return.
- Audio verification: actual recorded clip playback, effect ducking/restoration, protected message priority, artillery destruction, visibility/mute/skip, browser speech and audio availability. Diagnostics alone don't prove audibility.
- 0.37.0 engine and browser-layout CI jobs passed; mocked recognition is not proof of real mic behavior. Anthony reported a successful live voice test; the remaining device, browser and AT matrix is unverified. 0.37.1 adds pilot-radio.test.mjs to CI; verify current CI and real audio separately.
- Threat estimates and AI heuristics are approximate; review guided-blast and reaction edge cases if reproduced. Prior garage refreshDeployment and old shield-point narration concerns are unverified; inspect source before treating as active defects. Retain tests for finite repair/capacitor, shield mitigation/AI and catalog.
- Prior historical verification notes and experimental data are preserved in CHANGELOG.md and the immutable pre-audit snapshots.
