# Tactical Mech Sandbox — roadmap and status
Last updated December 14, 2026. Current version 0.34.2. Balance and quality work continues. See GAME_DESIGN.md and ARCHITECTURE.md.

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

- 0.26: equipment-derived Stability and Agility, passive evasion, variable Brace and active Evade. Both stances cost 2 AP. Evade uses V or the active mech’s actions, with sequential audio and battle diagnostics. AI compares expected incoming damage from direct and intended splash threats. Starting values and hit calculation are in GAME_DESIGN.md. Engine regression suite and 160 seeded battles across eight scenarios passed. Live NVDA and VoiceOver verification and manual balance playtesting are pending.

- 0.26.1: garage equipment options expose part stats, projected loaded weight and capacity, and deployment warnings while cycling. Preview and equip use the same replacement rules. Live screen-reader verification pending.

- 0.26.2: indirect fire for Heavy Artillery and Grenade Launcher. Rebaseline earlier artillery build comparisons for the new rules.

- 0.27: weapon-specific critical hits, attack and danger previews, AI expected value, spoken announcements, audio cues, and battle report fields. Critical rates are provisional. Engine regressions passed and 160 seeded battles across eight scenarios completed without timeouts. Live audio and screen-reader playtesting are pending.

## 0.28 Balance and quality
Controlled simulations, repeated seeds, compare same loadouts and scenarios before/after, mixed weapons, armor types, energy budgets, ammo exhaustion, shield stacking and stance choices. Repair module currently 20 Armor, two uses, 3 AP/15 Energy; earlier proposal reduce to 15 and consider duplicate limits, not yet approved/implemented. Earlier proposed shield charge limits obsolete after redesign. Shield upkeep/activation and passive shield stats provisional. Improve AI reload, energy and utility planning, tactical target priorities. Possible target designator, ECM, EMP, energy transfer, shield projection after core stable.

### 0.28 balance baseline

Ran 4,800 AI-vs-AI battles, 100 per build, encounter and ruleset. Seed sequence: 1214882974 + 7919 times the zero-based trial index. Compared 0.26.1 (direct artillery), 0.26.2 (indirect artillery), 0.27 (critical hits), and a scratch-only 0.27 variant with Heavy Artillery reload reduced from 4 AP to 3 AP. Timeouts: 0. Factory means both default loadouts unless stated otherwise. Artillery Atlas and Efficient Viper use the December 5 round-5 victory deployment, including starting ammo. Light-reactor hover Viper uses the earlier December 5 loss with the Evasion Controller. Rosters are Atlas and Viper against Titan and Wraith, with Reaper added in 2v3. Deployment uses composeEncounter.

| Encounter | Friendly builds | 0.26.1 wins | 0.26.2 wins | 0.27 wins | 3 AP variant wins |
| --- | --- | ---: | ---: | ---: | ---: |
| scrap-yard 2v3 | factory | 66 | 66 | 57 | 57 |
| scrap-yard 2v3 | artillery/factory | 96 | 78 | 68 | 68 |
| scrap-yard 2v3 | artillery/light | 33 | 2 | 5 | 6 |
| scrap-yard 2v3 | artillery/efficient | 53 | 12 | 12 | 10 |
| scrap-yard 2v2 | factory | 56 | 56 | 47 | 47 |
| scrap-yard 2v2 | artillery/factory | 74 | 72 | 91 | 91 |
| scrap-yard 2v2 | artillery/light | 23 | 24 | 23 | 24 |
| scrap-yard 2v2 | artillery/efficient | 61 | 61 | 47 | 47 |
| duel 2v2 | factory | 78 | 78 | 80 | 80 |
| duel 2v2 | artillery/factory | 98 | 80 | 83 | 83 |
| duel 2v2 | artillery/light | 47 | 63 | 66 | 67 |
| duel 2v2 | artillery/efficient | 49 | 86 | 85 | 87 |

Retain the 4 AP reload. The 3 AP variant changed win counts by at most two per 100 in this sample, and artillery shots per battle barely changed. The AI normally reloads an empty weapon only if no usable attack was found, so this test measures the current planner and does not estimate the full benefit of a human reload strategy. The reloading comparison below uses this baseline. Aim stays single-shot in this baseline. A same-weapon, same-target follow-up at half strength is a separate experiment.

### 0.28 AI reload update

Compared two reload policies over 1,200 seeded battles each using the same 12 build and encounter combinations. A policy willing to trade immediate shots for future fire increased artillery usage but dropped the efficient-hover Duel matchup from 85 to 55 wins. The shipped policy requires the mech to preserve estimated immediate firepower and improve next-turn firing potential at the current square. It changed one win count by one battle (light-reactor hover on Duel, 66 to 67 wins). All simulations completed. Targeted engine tests cover reloading alongside a backup shot, preserving an available stronger turn, and respecting minimum range.

## 0.29 Preset catalog and simulation matrix

The garage previews named presets and built-in reference builds before loading them. The matrix runner can combine different builds per combatant on both sides, using the same seeds across matchups. Garage exports supply personal drafts and named presets. Existing combat and balance rules are unchanged.
The default matrix completed 480 battles across 24 matchups. Forty hit the 30-round cap: Shield Bulwark plus Field Support versus map defaults accounted for 19 on Scrap Yard and 20 on Fortified Positions. Plasma Burst plus Close-Range Brawler versus map defaults accounted for one on Fortified Positions.

## 0.30 First Contact

First Contact prototypes fog of war with finite detection, hidden deployment, observed actions, last known positions and squad-aware AI. Regression tests cover startup, detection through terrain, direct observation, hidden actions in diagnostics and reveal/fire/retreat ordering. Twenty seeded default matches finished with no timeouts, with 3 friendly wins and 17 enemy wins. Live screen-reader and audio playtesting is pending. Masking, targeted jamming and active camouflage are subsequent milestones.

0.30.1 selects First Contact by default in the browser and labels full-visibility maps in setup.

0.30.2 adds detected Overwatch warnings during cursor movement and shortens Sequential Tactical narration. Attack, hit and destruction effects use structured outcomes.

## 0.31 Electronic warfare and contact intelligence

First Contact gains passive masking, targeted jamming, advanced radar and targeted scanning. Tests cover shared radar, contact loss and reacquisition, jam expiry, masking versus direct observation, and scan costs. All 20 default seeded headless matches finished, with 20 enemy wins. Treat that as a difficulty baseline for this encounter. Active camouflage, scannable object properties, and further balance work remain open.

0.31.1 adds friendly fire confirmation for manually fired blast weapons, including risk from misses.

0.31.2 anchors the first arrow-key step after a combatant shortcut to the commanded mech.

## Future, not committed to implementation

- Forced movement and collision rules. Consider mass, stability equipment and Brace for knockback resistance or immunity. Explore pushing a hostile into allied overwatch, hazards or traps. No displacement in 0.33.0.
- Tiered radar and scan intelligence for targets and objects. Separate contact detection from identification and analysis. Basic detection exposes only the contact and its location. Intermediate scans can identify a unit or object and reveal selected properties. Advanced radar or a sufficiently strong active scan can reveal target resistances and deeper object properties. Apply the same information limits to square labels, target previews, scan results, and damage forecasts so a basic contact cannot disclose resistances indirectly. Exact tier contents and thresholds remain open.
- Prerecorded WAV robotic dialogue and sound effects, optional substitution into existing audio event system. User can supply assets. Preserve successful Sequential Tactical pacing; no external paid service required. Establish asset naming/event keys, duration/volume, browser loading and fallback.
- Alternative initiative: CTB or alternating activations may reduce focus fire but fundamentally affects AP/Energy/overwatch/status durations and multiplayer. Not selected. Preserve team phases until deliberate design decision.
- End-turn/scan keyboard shortcuts (suggested, not assigned), phase summary shortcut, additional accessibility refinements.
- Destructible fortifications, objectives beyond elimination, advanced mobility, sensors/EW, squad building, persistent campaign/economy and asynchronous multiplayer. No backend yet.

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

## Known limitations and verification backlog
- Live browser/NVDA/VoiceOver behavior not independently validated by automated tests. User confirmed Sequential Tactical and successful 0.25.2 playtest. Test modifier-only presses during sequential playback in 0.25.3; browser speech may behave differently from NVDA.
- Friendly current/max Energy newly announced; verify F/Alt+F/Ctrl+F and arrow cursor in tactical/full detail. Ctrl+F/E can conflict with browser outside battlefield mode.
- Re-check complete UI startup and all DOM IDs after changes; syntax tests alone cannot catch missing IDs/undefined variables. Prior context flagged a possible garage refreshDeployment variable issue; inspect current source before treating as real bug. User successful playtest indicates no universal startup blocker.
- Headless harness and regression tests do not establish actual browser playback or balance. Native CI status not verified for latest release. Some older tests were replaced when shield points were removed; retain and expand coverage for finite repair, capacitor, actual damage under active shields, AI shield decisions and catalog descriptions.
- Threat estimates approximate, do not fully model scatter/coordinated attacks. AI heuristics not optimal. Guided blast/route edge cases and reaction API validation may merit later review; not confirmed current defects.
- Sequential presentation may still include legacy shield-point wording in old event code; inspect and remove stale logic where appropriate, never restore shield points. Active shield announcements should distinguish toggles and upkeep shutdown; current report snapshots may not explicitly log reset transitions.
- Latest battle report user stated victory, previous assistant described both surviving and Titan completed enemy phase; raw report should be reopened for exact statistics before using them as verified historical evidence. Do not infer gameplay interruption from skipped audio alone.

## New chat handoff
Read GAME_DESIGN.md, ARCHITECTURE.md, ROADMAP.md, and current source relevant to next milestone. Continue directly on main using GitHub tools. Use the 0.29 preset matrix for further Energy and utility testing. Update these documents and README with every substantive release; note exact tests, limitations and decisions. User prefers screen-reader-friendly plain text and code closing-brace comments.

Version 0.30.3 adds N in battlefield keyboard mode for Scan nearby terrain. Enemy narration continues during ordinary navigation and ends on explicit skip, a new enemy phase, mission restart or exit, or disabling the assistant voice.

## 0.32.0 — Movement planning

Implemented conditional undo in First Contact, reasons for blocked undo, and on-demand attack forecasts with alternate blast centers. Regression coverage includes the I6 shot, terrain-free ground targeting, three consecutive undos, discovery and reacquisition. Check P, R and repeated U with NVDA during the next playtest.

## 0.33.0 — Melee

Five melee parts, universal Body Slam, Brawler roster option, Close Quarters practice map, P and D support, AI and sound cues. In 100 seeded automated games per map, the friendly side won 97 Close Quarters drills and 1 First Contact battle. Neither batch timed out. The duel favors moving first. Review mixed squads and actual NVDA announcements before balancing.

0.33.1 increases default combat speech speed and remembers the selected rate. Playtest feedback clarified that B doubles as a quick AP check. Proposed Aim revision for discussion includes repeated attacks with the same mount and target, critical bonuses and spoken Aim levels.

## 0.33.2 tactical fundamentals

Persistent Aim, critical bonuses, status shortcut, exclusive stances, AI and hit forecasts implemented. Check S, stance dialog focus and speech pacing with NVDA. Jamming and critical hits interrupting overwatch remain proposals.


## 0.34.1 — Monochrome battlefield

Full-window desktop map and monochrome controls implemented. Chromium checks covered 19 scenarios at 1280 by 720, navigation at three additional desktop sizes and a narrow 390 by 844 viewport. Live NVDA and iPhone testing pending.


## 0.34.2 — Battlefield overlays

Chromium verified movement outlines on all 19 maps, overlapping coverage, hidden contacts, reaction point exhaustion, G and T, mobile preferences and reduced motion. Test with NVDA and VoiceOver on devices.
