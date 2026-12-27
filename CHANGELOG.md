# Tactical Mech Sandbox — historical changelog and experiment record

## 0.39.2 — Installed-part removal

- Add no-charge removal to Equipment shop with return to spares, empty mounts, damage-preserving statistics, accessible focus/status feedback and deployment gating for incomplete builds. Existing save format and tactical validation are retained.

## 0.39.1 — Anthem of Tomorrow

- Use Anthony's complete chosen Anthem of Tomorrow recording on the main title screen, encoded as a stereo MP3 for browser streaming. Preserve existing strategic/sandbox and combat music, settings, ducking and first-interaction autoplay policy.

## 0.39.0 — Echo Protocol: Conflict Reforged title and local campaign library

- New title artwork and main menu; accessible in-game menu, independent named campaigns, autosave/recovery/pre-deployment and named manual snapshots; import/export JSON. Legacy key preserved. Strategic-only snapshots retain accepted deployment behavior; no exact combat-turn restore. CI verification pending.

## 0.38.14 — December 21, 2026
- Package all 128 approved V2 computer recordings and add independent accessible enable, volume and test controls.
- Announce committed campaign operations and completions, mission outcomes/debrief, round changes, active scans and system-only command rejection; preserve pilot-owned feedback without duplicate computer callouts.
- Coordinate computer, pilot and assistant speech with music/effects ducking, cancellation, microphone gating and device preferences. No campaign or combat rule changes.

## 0.38.13 — December 21, 2026
- Add optional Commercial Operations, Research Laboratory and Engineering Workshop facilities with funded timed construction, direct worker recruitment/dismissal, staffing-scaled effects and full-staff bonuses.
- Accrue facility payments and operating costs per simulated minute, post whole credits at midnight and carry fractional credits; include scheduled income and cost forecasts in Company Overview and separate income from debrief expenses.
- Add accessible Base tab, construction-completion feedback, save migration and exact clock integration; preserve existing R&D minimums and tactical protocol.
- Add focused engine and Chromium/WebKit browser regressions, including legacy save/undo, partition invariance, staffing, midnight settlement and reload.

## 0.38.12 — December 20, 2026
- Convert campaign timestamps to integer minutes and keep exact fractional R&D work across time advances, pauses, staff changes and reloads. Round forecasts up to a minute, not an hour.
- Jump between scheduled events; process each part delivery, research completion, midnight payroll and recruitment in chronological order. Keep mission durations, hourly rates, expenses and tactical protocol unchanged.
- Automatically migrate existing hour-based saves and preserve valid developer undo; add 15-minute, 6-hour and next scheduled event controls plus existing hour/day/payroll controls. Update finance and R&D display and developer minute commands.
- Add focused minute boundary, partition invariance, save migration, stale undo, and pending deployment tests.

## 0.38.11 — December 20, 2026
- Initial manufacturing: fund one 1–10-unit ceramic armor plating batch after its blueprint is unlocked, compare cost with shop price, apply engineer headcount and Chief Engineer multiplier on the strategic clock, deliver each finished unit into spare inventory.
- Production runs concurrently with research and advances during missions and developer time. Pause/resume and staffing shortages retain paid work. Manufacturing expenses reconcile in Company; readiness, debrief and live status show production and deliveries.
- Add validated manufacturing schema v1 to older saves with empty order history and no extra costs. Initial R&D loop complete; defer larger strategic simulation and focus on playtesting.

## 0.38.10 — December 20, 2026
- Research catalog and selection show explicit minimum scientist/engineer staffing, employed counts, required prior technologies and unmet prerequisites. Starting/resuming requires all gates, and cutting staffing below a minimum pauses an active project without any loss of paid progress.
- Research schema v3 safely migrates v2 projects, pausing only underqualified active work without new hires, charges or revoked completed technologies. Existing research rates, financial bonuses, blueprint/prototype rewards and one-project workflow remain unchanged.

## 0.38.9 — December 20, 2026
- Correct R&D to bulk nameless scientist and engineer workforces, separate named specialists, optional Chief Science Officer and Chief Engineer (one position per person), competency-based department multipliers, and distinct payroll/transaction categories.
- Staff can research without a chief. General-worker count drives work, removing all scientists pauses work, and engineering potential output is calculated but manufacturing is deferred.
- Migrate v1 research saves atomically: existing named hires become specialists, active project leader becomes Chief Science Officer, five general scientists per old hire are granted without fee; funded research and cash are retained, with new staff wages from the next payroll. No tactical changes.

## 0.38.8 — December 20, 2026
- Optional R&D tab with Overview, Research, Engineering blueprints and Personnel; three provisional rated scientist offers, single active project, four connected technologies, paid-once funding, pause/reassign, estimated completion and completion announcements.
- Research advances with the existing strategic clock, including mission settlement, with persistent progress, prototype ceramic plating and repair, parts and ammunition cost benefits. Scientist salaries and recruitment reconcile in company finances. Backward-compatible additive save migration; no new mandatory costs or tactical engine changes.
- Manufacturing orders, staff headcounts, expanding recruitment pools and real-time persistence remain deferred.

## 0.38.7 — December 20, 2026
- Gross reward/strategic hour and payroll deadline warnings in mission tables/briefings; completed-day financial comparisons and average income, expenses and net earnings. No gameplay or save-schema changes.

## 0.38.6 — December 20, 2026
- Remove capital received and developer adjustments from the daily Overview only; preserve detailed reporting and ledger reconciliation.

## 0.38.5 — December 20, 2026
- Daily strategic operating overview: realized income, expenses and profit/loss, source breakdowns, cash reserve, remaining hours and next-payroll projection; Today and Last 24 hours report filters. No balance or save-schema changes.

## 0.38.4 — December 20, 2026
- Company financial dashboard, categorized ledger migration, period filters, charts and accessible tables; complete transaction history and existing strategic clock. No economy rebalance.

## 0.38.3 — December 19, 2026

Player-accessible pilot callsign and owned-mech rename dialogs, entered from Personnel Roster and the Garage selected-mech card. Validated labels, reserved/duplicate callsign protection, subsequent recruit collision avoidance, explicit stable ID priority in developer commands, immediate persistence and focus restoration. No economy, combat mechanics, historical records, voice profile or save schema changes.

## 0.38.2 — December 19, 2026

Developer-only strategic terminal with backtick shortcut, native modal/focus restoration, 20 persistent commands, spoken results, built-in help and DEVELOPER_COMMANDS.md. Explicit validated mission visibility/reopen/complete, credit ledger, spare inventory, crew/hull grant and assignment, repairs, recruitment and simulated-time commands. Backup-first one-level undo guarded against active deployments, normal gameplay edits and stale tabs. Optional validated mission overrides and recruitment generation counters preserve schema version 2, normal missions and sandbox behavior. No network edit channel or arbitrary code execution.

## 0.38.1 — December 19, 2026

Procedural pilot recruitment, skill modifiers, six persistent voice profiles, dynamic payroll, independent hull assignments, complete mech procurement and up to five assigned operational campaign mechs. Validated version-2 campaign migration keeps the existing storage key and legacy active battles neutral. Personnel and Garage procurement tabs, squad selection, service records and Blackout squad recommendation. Package prices use a provisional 55% factory bundle discount; no mission rewards or enemy force changes. New personnel model and browser integration tests; real AT/audio and Blackout playtest remain necessary.

## December 19, 2026 — pilot and mech procurement design approved (documentation only)

Following the Operation Blackout playtest with only Atlas and Viper, prioritize expandable squads ahead of R&D/engineering. Document procedural pilot identities/callsigns and stable radio profiles, nine rated competencies, recruitment and payroll, independent owned mechs and assignments, complete build purchases, deployment eligibility, save migration and regression acceptance in STRATEGIC_DESIGN.md section 13. Initial balance is provisional; pilot progression and deep staffing remain deferred. No runtime or version change.

## 0.38.0 — December 19, 2026

Strategic-first launch; developer-only sandbox entry. Three ordered authored main contracts, three provisional factions, one optional demolition contract, and engine-owned designated-target, survival and object-destruction objectives. Public mission object labels, attack menus, typed/voice targeting, progress and bonuses; authored retry IDs and additive v1 save compatibility. R&D and engineering deferred.

## 0.37.9 — December 19, 2026

Remove the full-repair prerequisite for campaign part browsing and refits. Preserve absolute armor damage on direct and spare installations; prevent wreck revival or zero-armor swaps. Add purchase-to-spare-inventory as a separate transaction, with matching preview and state-validation checks.

## 0.37.8 — December 19, 2026

Restore full line-by-line current mech statistics in the strategic garage, share loaded-weight inspection with the sandbox, and show exact current/projected installation values plus replaced parts and detailed specifications without mutating the campaign.

## 0.37.7 — December 19, 2026

Replace the long strategic page with a fixed-viewport command center and independent primary/sub-tabs for missions, garage, company, debrief and settings. Garage adds a presentation-only equipment slot filter. Preserve existing campaign model, battle handoff and save format.

## 0.37.6 — December 19, 2026

Replace strategic contract dropdown with accessible tabbed mission tables, per-row acceptance and native modal briefings. Current generated contracts remain jobs; main/special tabs await authored missions. No campaign schema or combat rule changes.

## 0.37.5 — December 19, 2026

Add supplied cash-register, repair and installation sounds to successful strategic operations, garage installations and tactical repairs; position telemetry and native voice end-turn coverage. Hidden typed-only developer battle simulation and forced test outcomes gated by the release switch.

## 0.37.4 — December 19, 2026

First strategic vertical slice: create and save a company, seeded job board, simulated time and daily expenses, tactical deployment, itemized credit settlement, persistent condition, repairs and equipment purchase/spares. No combat rules changed. Browser mid-mission reload restarts deployment from saved start; no final Ironman policy. Added model tests and desktop/mobile end-to-end CI coverage; all balance values provisional.


Not current rules. Historical descriptions, numbers, next milestones and verification claims may be superseded. Use GAME_DESIGN.md, ARCHITECTURE.md, ROADMAP.md and current source for current behavior. Read this file only for historical work.

## Recent release history (latest first)
- 0.37.3: Clear every submitted typed command while retaining bounded Up/Down history. Add named or active-mech contact/target reports, direct visual, radar-only, shared visual and friendly filters, relative geometry and public firing line-of-sight. Persist voice enable and mode locally without arming the microphone automatically. Combat and equipment rules unchanged.
- 0.37.2: Integrate 240 generated command replies (40 per six pilot profiles, 1,056 total clips), reference-matched radio DSP and reused opening/closing squelch. Contextual feedback for committed typed/voice combat orders, weapon/mount ambiguity and missing details, public rejection, misunderstood orders and explicit cancellation. Protected combat radio remains authoritative; no combat balance, schema or equipment changes.
- 0.37.1: Unit–action–target command shorthand, compact/whole-word weapon names, expanded natural aliases, public callsign shorthand, named AP/current-max status, and bounded weapon clarification shared by typed and voice orders. Reply with name, mount or number, recall the original, or cancel. Temporary stock pilot prompt; no new audio clips, catalog/schema or combat rule changes.
- December 18, 2026 documentation milestone (runtime unchanged): Anthony reported 0.36.9 command console and 0.37.0 native voice commands working well in live play. 0.37.0 commit 2a4c85c0802d2e48e41364c077eddfbac6fe29c2 had successful engine and browser-layout CI jobs (run 50385351315, mocked speech recognition). Browser/mode/AT details of the manual test were not specified. Phase 4 planning revised to avoid exhaustive weapon-specific speech, prioritize vocabulary, then equipment identity, clarification, reusable acknowledgments and compound orders. See current ROADMAP/ARCHITECTURE.
- 0.37.0: Optional native browser voice commands: active hold or toggle F8, passive “Tactical command” wake prefix, native Voice toggle, explicit session opt-in, speech/modal pause, lifecycle shutdown and shared validated typed/voice dispatch. Browser provider may process speech remotely. No combat rules changed.
- 0.36.9: Persistent desktop command line below telemetry, shared mobile Commands/Log input, successful-order clearing, bounded per-mission history, Escape to battlefield, help/squad/weapons orders and neutral command receipts. Combat behavior unchanged.
- 0.36.8: Console opens with F2 or Alt+Shift+C, including from form fields; key/code fallback, modal safety and browser shortcut coverage. Fixed browser test request URL invocation.
- 0.36.7: Tactical Command Interface phase 2; native command console, Alt+Shift+C, typed or OS-dictated orders, explicit submission, exact public callsign/weapon/contact resolution, row-letter coordinates and shared validated combat dispatch. No game microphone access or balance changes.
- 0.36.6: Tactical Command Interface phase 1; shared command registry, dispatch and generated shortcut help, compact Commands panel, separate Settings and Help disclosures, persisted single-key and square-detail preferences. Core combat and audio unchanged.
- 0.36.5: Persistent desktop combat telemetry terminal, explicit color-coded message categories, independent scroll and Jump to latest; same public log remains newest-first in mobile Log panel. Combat and audio timing unchanged.
- 0.36.4: Screen-aware looping menu and combat music; separate persisted audio controls and optional music ducking during pilot/assistant dialogue, with native Settings disclosure on menu, garage and Mission.
- 0.36.3: Persistent battlefield and eight mutually exclusive command panels on mobile and desktop; multi-level zoom, non-gesture camera panning/centering, cursor-follow and optional expanded map, docked action dialog, scoped focus and viewport regression tests.
- 0.36.2: Responsive phone battlefield and command strip, enlarged pannable grid, and viewport-bounded action dialogs; desktop state graphics and engine rules retained.
- Require a separate mech destruction cue after lethal artillery hits ([6109ffe](https://github.com/antlaw0/tactical-mech-sandbox/commit/6109ffec104a6928611e5d81faed266ebfe6ef56))
- 0.36.1 Announce confirmed shots by default and separate mech destruction from weapon impact ([aa41744](https://github.com/antlaw0/tactical-mech-sandbox/commit/aa417442498c5f3c42762319f592c72ee2d9936a))
- 0.36.0 Sequence pilot reactions per attack, prioritize critical calls and duck effects ([8b476a9](https://github.com/antlaw0/tactical-mech-sandbox/commit/8b476a9ea9368ae5e668270255370a46023b8185))
- 0.35.2 Preserve confirmed fog hits, prioritize kill calls and trace pilot playback in battle reports ([8d89773](https://github.com/antlaw0/tactical-mech-sandbox/commit/8d89773c5d49f69f88226dc2da5252e237a2158c))
- 0.35.1 Integrate 270 supplemental pilot transmissions for selection, movement, losses, contacts and evasion ([cd5b012](https://github.com/antlaw0/tactical-mech-sandbox/commit/cd5b012bfe60f91e410c8333fa4cc326daa7dbdd))
- 0.35.0 Add restrained friendly pilot radio with 546 compressed transmissions, movement probability and separate volume ([8483826](https://github.com/antlaw0/tactical-mech-sandbox/commit/8483826ee63d17dbbea81435dc16a0bcc44babd2))
- 0.34.2: Show movement, cover, teams, cursor and known overwatch on battlefield ([c2d5f73](https://github.com/antlaw0/tactical-mech-sandbox/commit/c2d5f7313b87170aae9875dd9b77741558cfb8b7))
- 0.34.1: Fill desktop viewport with high contrast battlefield and accessible mission controls ([f279507](https://github.com/antlaw0/tactical-mech-sandbox/commit/f2795072f8bdaa2882cb3ea8129c2aaa6089d008))
- Release 0.34.0: configurable pilot intelligence and role-aware overwatch routing ([fb536c5](https://github.com/antlaw0/tactical-mech-sandbox/commit/fb536c5f038fb18195629e93ab9c3869dd731e5b))
- Release 0.33.5: scale explosive impact audio by distance from intended square ([f651b27](https://github.com/antlaw0/tactical-mech-sandbox/commit/f651b27ccad2630a1acd0841110834a0cd5a9df8))
- Point playtest link to 0.33.4 ([27e5be8](https://github.com/antlaw0/tactical-mech-sandbox/commit/27e5be8153d541fdcd36639a14298cba8948fbd5))
- Release 0.33.4 with per-square mobility audio, sequenced artillery and persistent battlefield navigation ([6e8d6e9](https://github.com/antlaw0/tactical-mech-sandbox/commit/6e8d6e9bae049ab0ea6c49c1fceba68a8b1cccae))
- Release 0.33.3 with recorded tactical sound effects ([ae6dd3e](https://github.com/antlaw0/tactical-mech-sandbox/commit/ae6dd3ed6828e2a6d654eeab5d05f7b6872c56b5))
- Release 0.33.2 with persistent Aim, exclusive stances, status and intelligence-aware forecasts ([603a7cf](https://github.com/antlaw0/tactical-mech-sandbox/commit/603a7cf98e3554cd80398b762ed58f24c3a7fb7c))
- Speed up combat narration and remember speech rate in 0.33.1 ([f176cb3](https://github.com/antlaw0/tactical-mech-sandbox/commit/f176cb3dc84bdce740049d7cd24884acb8117bce))
- Release 0.33.0 with melee, Body Slam, Brawler AI and Close Quarters practice ([d244dce](https://github.com/antlaw0/tactical-mech-sandbox/commit/d244dce6e8b84adc6e8ae185c1f62aded0c666ee))

December 17, 2026: documentation consolidation only; no runtime version change.

## Latest README release notes (0.36.1 baseline, historical snapshot)
## Pilot radio

Confirmed kills always pass the probability check, including observed kills in fog. Hidden damage cannot trigger a confirmation. The exported battle report includes a radio array with round, action number when applicable, speaker, pilot, trigger, clip key, probability, roll, playback state and reason. Null means the decision did not reach that stage. Playing indicates Web Audio started the source. Completed indicates it ended normally. Neither confirms hardware volume. Only the latest export reflects subsequent playback changes.

Toggle Pilot radio or adjust Pilot volume in Audio settings. Friendly Atlas and Viper get matching voices when available. Other seats draw distinct remaining pilots per deployment. One successful move gets a single 10% roll per square actually travelled (capped at 100%). Overwatch reactions compete with that acknowledgment. Pilot reports follow individual attacks during enemy playback. Skip cancels outstanding phase audio. Instant mode keeps its immediate summary and plays combat reports with the effects. Protected reports for critical hits, critical armor and destruction bypass chatter cooldowns. A lethal hit uses a destruction line, and a critical armor crossing uses an armor warning. Always announce pilot hits and misses is on by default. Turn it off in Audio settings for 50% hit and 60% miss chances. Confirmed destruction has its own mechanical breakup cue after weapon impact, including artillery. Heavy damage has a 75% chance. Effects fade to 35% of the configured level during pilot speech. Computer narration waits for the transmission to finish. Combat rolls, mechanical steps and accessibility announcements are independent.

Selection pauses 550 ms before a 24% chance to acknowledge. A fatal hit can trigger a final transmission or one surviving pilot’s reaction. Fog contact calls use public reports only.

The 816 mono Vorbis clips include both squelch sounds. Each entry in pilots/index351.json identifies a pack, byte offset and byte count. Packs contain consecutive complete OGG files, fetched only when needed. Avoid caching more than eight compressed packs.

## Tactical overlays

Press G on a square or in keyboard battlefield mode to toggle tile coordinates. Open Menu for the same control, a blinking cursor toggle and Battlefield symbols. Both preferences persist locally. T still opens targeting.

## Full-window battlefield

On desktop the battlefield fills the browser viewport. Use Menu in the top-left corner or scroll down for mission controls. Return to last square or press Alt+Shift+G for keyboard battlefield mode. Narrow screens keep controls below the map in a separate scrolling region.

## Tactical intelligence

Each occupied enemy slot has a tactical intelligence selector. Default levels are Brawler 1, Reaper 2, Atlas and Viper 3, Titan 4 and Wraith 5. Each level adds 20 percentage points of overwatch awareness, from 20% to 100%. Restore default combatants resets overrides. Battle reports record tacticalIntelligence per unit.

One deterministic roll per mech per round controls whether it accounts for known overwatch during planning. Hidden contacts and unidentified radar blips cannot contribute. Movement still triggers eligible reactions even when the planner overlooked them. A committed move continues if a hidden unit is discovered along the way.

Routes are scored using movement cost, expected damage after passive evasion and resistance, remaining armor, overlapping reactions and role. Assault units accept more exposure. Snipers avoid it. Healthy defenders give extra weight to shielding a weaker ally who acts later. A watcher contributes once per route. Safer detours consume actual movement points.


## Prior canonical document snapshots
All original material, including historical architecture/design wording, is preserved at the pre-audit commit `6109ffec104a6928611e5d81faed266ebfe6ef56`.
- [Original README.md](https://github.com/antlaw0/tactical-mech-sandbox/blob/6109ffec104a6928611e5d81faed266ebfe6ef56/README.md)
- [Original ARCHITECTURE.md](https://github.com/antlaw0/tactical-mech-sandbox/blob/6109ffec104a6928611e5d81faed266ebfe6ef56/ARCHITECTURE.md)
- [Original GAME_DESIGN.md](https://github.com/antlaw0/tactical-mech-sandbox/blob/6109ffec104a6928611e5d81faed266ebfe6ef56/GAME_DESIGN.md)
- [Original ROADMAP.md](https://github.com/antlaw0/tactical-mech-sandbox/blob/6109ffec104a6928611e5d81faed266ebfe6ef56/ROADMAP.md)

## Historical milestone and simulation records (from prior ROADMAP.md)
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


## Historical limitations and verification backlog (as previously recorded)
- Live browser/NVDA/VoiceOver behavior not independently validated by automated tests. User confirmed Sequential Tactical and successful 0.25.2 playtest. Test modifier-only presses during sequential playback in 0.25.3; browser speech may behave differently from NVDA.
- Friendly current/max Energy newly announced; verify F/Alt+F/Ctrl+F and arrow cursor in tactical/full detail. Ctrl+F/E can conflict with browser outside battlefield mode.
- Re-check complete UI startup and all DOM IDs after changes; syntax tests alone cannot catch missing IDs/undefined variables. Prior context flagged a possible garage refreshDeployment variable issue; inspect current source before treating as real bug. User successful playtest indicates no universal startup blocker.
- Headless harness and regression tests do not establish actual browser playback or balance. Native CI status not verified for latest release. Some older tests were replaced when shield points were removed; retain and expand coverage for finite repair, capacitor, actual damage under active shields, AI shield decisions and catalog descriptions.
- Threat estimates approximate, do not fully model scatter/coordinated attacks. AI heuristics not optimal. Guided blast/route edge cases and reaction API validation may merit later review; not confirmed current defects.
- Sequential presentation may still include legacy shield-point wording in old event code; inspect and remove stale logic where appropriate, never restore shield points. Active shield announcements should distinguish toggles and upkeep shutdown; current report snapshots may not explicitly log reset transitions.
- Latest battle report user stated victory, previous assistant described both surviving and Titan completed enemy phase; raw report should be reopened for exact statistics before using them as verified historical evidence. Do not infer gameplay interruption from skipped audio alone.



## Historical release notes (from prior README.md)
## Combat foundation

- engine.js owns unit creation, movement, line of sight, attack previews, action resolution, seeded randomness and AI.
- createUnit defines per-unit maximum AP/MP, equipped weapon IDs, accuracy/evasion modifiers, damage resistances and controller/profile metadata.
- attackPreview is the shared authority for legal attacks, reasons, cost, hit probability and damage. resolveAction returns structured results for movement and attacks.
- All teams use the same rules; starting builds now derive AP, MP, armor and mounted weapon instances from equipment.
- Cover is physical: scrap barricades are low cover, concrete barriers and rocks are full cover. Low cover halves accuracy per intervening square; full cover blocks fire. No adjacent bonus or direct-hit damage penalty.
- AI evaluates legal firing positions and targets using expected damage, kill potential, exposure, movement cost, cover and profile-specific range preferences. Scout, defender and sniper profiles are provisional weights.
- main.js owns the accessible UI, cursor, contextual menus, ARIA announcements and sound dispatch. Do not duplicate combat rules here.
- audio.js plays local MP3 effects from sounds/ through Web Audio and synthesizes fallback cues. sound-samples.js maps recordings to game events.
- No fog of war, heat, shields or active reactions yet.

## Testing

Use Node.js 22 or newer:
`node --experimental-default-type=module engine.test.mjs`

## Next milestone

Garage playtesting, balance and selectable scenarios.

## Equipment foundation (0.14)

- equipment.js defines the 30-part catalog, nine slots, unique mounted instances, required slots, multi-slot validation and preset builds.
- All parts contribute armor and dry weight once; weight above 100% reduces movement by tiers and above 200% prevents deployment.
- Base AP 6 plus part modifiers. MP derived from mobility and total dry weight. RP base 1 is reserved for later reactions.
- Weapon definitions contain future energy, ammunition and reload parameters; these resources are enforced in 0.15.
- Reactor capacity, regeneration and ammo storage are enforced in 0.15.
- Atlas, Viper, Reaper, Titan and Wraith use distinct builds. Weapon instances have slot-qualified names and IDs.
- LOS corner rules revised in 0.15.

## Range accuracy (0.14.1)

Weapon-specific falloff is subtracted from base accuracy for each Manhattan-distance square beyond minimum legal range. Cover, accuracy and evasion modifiers still apply. Pre-cover chance is clamped to 5–98 percent; low-cover multipliers apply afterward. Maximum and minimum range remain hard limits. AI and UI use the same preview. Values are provisional.

## Combat resources (0.15)

- Energy starts full and regenerates at the start of each team's phase; attacks consume energy even when they miss.
- Four reserve ammo pools (light/heavy/missile/artillery), separate magazines by weapon instance. Ammo weights .1/.4/2/4 and reserve storage costs 1/2/5/10 respectively.
- Reload transfers reserve ammunition to a magazine, up to capacity, spending weapon-specific AP. Loaded ammunition occupies weapon magazine space, not reserve storage.
- All ammunition contributes to weight. Maximum MP changes when weight changes, but remaining MP is not replenished until the next phase.
- Initial mission reserves: Atlas 6 heavy and 3 missile; Viper 12 light; Reaper 15 light; Titan 10 heavy and 5 missile; Wraith 4 heavy and 1 missile. All magazines start full. These are provisional.
- Superseded in 0.15.1: isolated corner grazes have no effect, two full-cover objects sealing a corner block fire.
- AI checks resource availability and reloads when no legal attack is available. Reload planning and energy conservation heuristics remain basic.
- Reload through active friendly mech actions or L in keyboard battlefield mode. Existing controls retained.

## Terrain and splash (0.15.1)

- Weapons can target enemies, empty squares and terrain; direct attacks against friendly mechs are not allowed. Terrain is not destructible yet.
- Missile radius 1, heavy artillery radius 2, light rocket radius 0. Manhattan radius, damage multiplied by .5 per square from impact. Blast damage applies to all living mechs, including shooter and allies.
- Blast lines ignore intervening mechs, but full cover blocks them and low cover halves damage per crossed tile. A low-cover impact absorbs half of outward blast damage. Full-cover impacts only propagate toward the attacker's side.
- Explosive misses caused by cover can impact a crossed low barrier. Other misses scatter to a legal cardinal neighbor of the intended square, or leave the battlefield when none exists.
- AI evaluates nearby empty/terrain impact squares and direct targets, weighting friendly damage negatively. Scores use intended-impact probability, not full scatter expectation.
- T in battlefield mode opens targeting actions for the cursor. Mobile Targeting mode toggle changes square activation; firing resets it. Menus announce intended splash effects and friendly-fire warnings.
- Garage implemented in 0.16.

## Garage (0.16)

- Main menu offers Enter garage and Start playtest. Both friendly loadouts are independently editable and auto-saved in browser localStorage under tactical-mech-sandbox.garage.v1.
- Named individual mech loadouts are reusable on either friendly mech; save, load, delete and factory reset controls are available. Equipping a multi-slot item replaces all conflicting items, announced in preview. Replacement magazines default full; reserves are retained and editable.
- Garage previews loaded weight, reserve storage, armor, AP/MP, energy, regeneration and deployment errors. Invalid drafts can be saved but cannot deploy.
- Every new battle reconstructs units from copies of the active configurations; damage and resource consumption never modify the garage. Restart repeats the same builds. Mission controls allow returning to garage or main menu.
- Storage is browser/device/origin specific, not cloud synchronized. Storage errors are reported; session edits remain usable.

## Tactical awareness (0.16.1)

- D assesses the active mech at the cursor without changing battle state or using RNG. Enumerates hostile movement, legal direct and splash targets, refreshed AP/energy and optional reload-before-fire. Reports the strongest repeated single-weapon attack sequence per enemy, summed expected damage relative to current armor. Not a prediction of actual AI decisions; scatter, mixed weapon sequences and coordinated enemy movement are excluded.
- U reverses the latest successful friendly movement globally, restoring position and MP. Successful attacks/reloads and ending the turn clear history. Rejected actions do not. Matching mobile buttons are available in mission controls.
- No changes to combat balance or garage storage format.

## Automated battle simulation

Run `node --experimental-default-type=module simulate.mjs 100 scrap-yard 1` with Node 22. Scenarios: scrap-yard (2v3), duel (Atlas vs Titan), skirmish (2v2). Arguments are battle count, scenario, starting seed; add --trace to include chronological action logs and per-battle results. Both teams use engine choosePlan and resolveAction. Programmatic batch options include custom loadouts, alternate planners by team and maximum rounds (default 30). Timeouts are counted as draws and separately reported. CI runs 20 battles per scenario after regression tests. This simulator is headless and does not validate screen-reader interaction.

## Scenario architecture (0.17)

- `scenarios.js` defines dimensions, terrain, deployment positions, teams, build presets and descriptions for eight scenarios. Both manual playtests and automated simulation use `newGame(seed, loadouts, scenario)`.
- Main menu provides a scenario selector. Duel and mirror require only Atlas. Mirror copies the current Atlas build. Other scenarios deploy Atlas and Viper. Existing garage storage remains unchanged.
- Runtime terrain and bounds are taken from each game instance; legacy helper calls without a game retain Scrap Yard defaults.
- Current objective is elimination in every scenario. Survival, three-member friendly squads and player-facing custom scenario construction remain future work.
- AI includes scatter-aware scoring and end-of-activation repositioning; baseline scoring and simulation retreat toggles remain available.
- CI covers all eight scenarios with 20 seeded battles each. Browser and assistive technology behavior still require manual validation.

## Expanded equipment (0.18)

- 58 parts, including 19 weapons. Existing IDs, presets and storage format unchanged. Added 11 structural parts, 10 weapons and 7 passive utilities.
- Penetration reduces effective resistance multiplicatively, not cover. Railgun .75, siege cannon .40. Plasma and grenade weapons use existing splash/scatter rules. Grenades use artillery ammo; hover and quadruped use ordinary movement.
- Seven experimental Atlas builds tested across duel, scrap-yard and siege (10 seeds per scenario each): rail 20/30 wins, plasma 9/30, mobile 19/30, siege 23/30, guided 23/30, rotary 15/30, heavy laser 15/30. Provisional build-level results, not isolated weapon comparisons. No active utility, indirect fire or status effects yet.

## Battle diagnostics (0.18.1)

Copy battle report exports compact JSON containing scenario, seed, deployed equipment and initial/final stats, chronological full messages, action probabilities, rolls, impact, and before/after resources for actors, targets and changed units. Show battle report provides a manual copy fallback. The visible log is abbreviated; spoken action feedback retains detail. Reports are session-only and replaced on restart. No personal data or localStorage library is exported. Aim, brace and overwatch are not implemented yet.

## Reaction reliability (0.20.1)

- Reserved reaction attacks no longer temporarily mutate AP or accuracy. RP and ammunition are consumed only on a legal reaction; diagnostic snapshots record actual resources.
- Headless simulator uses action observer for direct and reaction damage attribution, validates RP and total armor loss, supports per-team `overwatch` toggles, and reports reservations, reaction attacks, hits, damage and guided attacks.
- 160 seeded battles across eight scenarios completed without timeout or damage-accounting discrepancies. Overwatch was exercised in mirror duels; broader tactical AI improvements remain future work.
- Regression tests cover lethal movement interruption, undo lockout, RP/AP accounting, guided routing and enclosed targets.

## Active utilities and accessible garage (0.21)

- Repair module: hand, 3 AP, 15 Energy, 20 Armor to self or adjacent ally, two uses per mission. Shield generator: shoulder, 2 AP, 20 Energy, 25 shield, three uses, expires on own reset. Emergency capacitor: shoulder, 2 AP, restores up to 30 Energy, two uses. No resurrection or permanent resource changes; shields absorb post-resistance damage.
- Q or active utility button opens target/module actions. Active mech context menu also lists utilities. Reports include uses and shield state. Garage summary and comparison use individual block lines.
- Initial AI uses utilities after offensive actions and retreat; not a dedicated support planner. 160 custom Atlas utility-build simulations, four mirror timeouts, no detected resource or damage accounting violations. Other planned utility effects remain deferred.

## Part descriptions (0.21.1)

All 61 catalog entries have concise tactical descriptions covering strengths and trade-offs. The garage announces only the selected description on selection changes; detailed statistics and comparisons remain separately readable without a long automatic announcement. Corrected the shield regression expectation (seven damage against an unresistant target). No equipment balance changes.

## Custom encounters (0.22)

17 named battlefield configurations, independent friendly/enemy rosters of one to five combatants, repeated templates allowed. Atlas and Viper use current garage builds on either team; other templates use presets. Map selection preserves roster; default roster button restores map defaults. Extra combatants occupy open cells near their team's original deployment anchors. Restart retains encounter. Garage live description includes part name first.

## Enemy phase audio (0.23)

Cinematic (default), Instant summary, Tactical voice and Detailed narration modes. Combat resolution remains synchronous; the independent presentation queue can be canceled with Escape in battlefield keyboard mode or Skip enemy presentation. Full action diagnostics are retained. Browser speech synthesis is optional, with screen-reader summary fallback. The optional voice asset map in audio.js accepts event keys and relative recording URLs; no recordings are bundled. Cinematic sound montage is capped at 18 events. In this historical release, user commands could cancel playback. Browser-specific speech and assistive-technology behavior requires manual testing.

## Sequential Tactical audio (0.23.1)

Default enemy presentation plays individual movement steps, chassis-specific cues, weapon-specific synthesis, concise action speech and severity-specific impacts. Nested reaction records are interleaved at their actual trigger coordinates without changing combat state or diagnostic data. Normal speech and effect pacing are defaults. Instant, Cinematic and Detailed modes remain available. Audio quality and screen-reader interaction require manual listening tests.

## 0.24 Damage specialization

Fortified core: kinetic resistance 30%, explosive resistance 10%, energy vulnerability 10%. Armored head and reinforced arms each add 10% kinetic resistance. Insulated core: 30% energy resistance, 10% kinetic vulnerability. Blast-resistant core: 30% explosive resistance, 5% energy vulnerability. Ceramic and blast plating provide 20% resistance to their respective types. Combined resistance capped at 75%, vulnerability at 50%. Penetration reduces positive resistance only. Siege cannon damage 55, penetration 60%; all resource costs unchanged. Garage and battlefield inspection expose damage profiles; attack previews show effective resistance. Sequential Tactical remains default. Accuracy, stances, critical hits and utility limits unchanged.

## 0.25 Accuracy and continuous energy shields

Weapon accuracy is now weapon-specific (70–90% base), maximum pre-cover hit chance 95%, Aim bonuses 10/15/17.5 percentage points cumulative. AI considers marginal accuracy improvement and preserves defensive AP in some situations. Shield points removed: compact hand and heavy shoulder energy shields activate for 1 AP and 10/18 Energy, then cost the same Energy at each own turn reset after regeneration; insufficient upkeep disables them. Only one active energy shield per mech; off is free. Physical hand/shoulder shields grant passive Armor and resistance. Resistance caps and penetration apply to combined active resistance. Existing shield-generator IDs remain compatible. Sequential Tactical remains unchanged. Repair balance remains pending.

## 0.25.1 Target navigation

E selects nearest living enemy relative to active friendly mech. Alt+E and Alt+Shift+E cycle strictly unobstructed targets (no full or low cover or intervening mechs). Ctrl+E and Ctrl+Shift+E cycle all living enemies by Manhattan distance. Buttons provide equivalent forward selection. Target announcement includes resistance profile, range, line of sight, available weapons, predicted damage and accuracy. Selection consumes no AP or MP.

## 0.25.2 Friendly and enemy navigation

F/E selects nearest other friendly/enemy. Alt+F/E cycles units in line of sight, including low cover; Ctrl+F/E cycles all by distance. Add Shift to Alt or Ctrl for reverse cycling. Friendly cycling commands selected mech and retains original reference during consecutive cycling to avoid bouncing. Low cover still halves hit probability per intervening tile.

## 0.26.1 Garage part previews

In Compatible equipment, each option includes the part stats and projected loaded mech weight. The preview accounts for replaced mounts, starting magazines and reserve ammo. Equip selected part applies the preview.

## 0.26 Stability, Agility, and Evade

Press B to Brace or V to Evade in keyboard battlefield mode. Both cost 2 AP and are available in the active mech's action menu. Mobility equipment determines Brace damage reduction and the active Evade bonus. Passive evasion is capped at 10 percentage points and combined evasion at 35. The garage lists each build's defensive stats.

## 0.25.3 Accessibility correction

Standalone modifier keys (including Control used to stop NVDA speech) no longer cancel enemy presentation. Escape explicitly skips the presentation; normal gameplay commands could still interrupt it in 0.25.3. Friendly navigation and tactical/full battlefield square announcements include current and maximum Energy. No combat rules changed.

Heavy Artillery (4–10 squares, two shoulders) and the Grenade Launcher (2–4 squares, one hand) use indirect fire. Shots and scatter can cross obstacles. Cover still affects blast damage from the impact square. Normal and Overwatch shots share trajectory rules. Line-of-sight navigation still reports actual sight.

## 0.27 Critical hits

Critical chance is conditional on a hit. Most weapons start at 5% for 1.5× damage. Autocannon, rotary cannon, and siege cannon start at 10% for 1.5×. Sniper rifle and railgun start at 15% for 1.75×. The damage multiplier applies before resistance and Brace. Splash, scatter and ground-targeted attacks deal ordinary damage. The directly targeted mech can take critical damage from a direct explosive hit.

## 0.28 AI reloading

The AI can reload an empty weapon while another is usable when it can preserve its current firing potential and improve its next-turn options.

## 0.29 Preset catalog and matchup testing

In the garage, choose a **Loadout preset to preview**. Browse its equipped parts by mount, starting magazines and reserves, and derived mech statistics. Use **Load preset onto selected mech** to apply it. **Export my Atlas and Viper loadouts** downloads both current drafts and all named saves as JSON.

Run the built-in matrix with Node 22 or later. It compares four friendly squads against two opposing rosters on three maps, using 20 identical seeds per matchup.

```sh
node preset-matrix.mjs
node preset-matrix.mjs --list
node preset-matrix.mjs --list tactical-mech-garage.json
node preset-matrix.mjs my-matrix.json tactical-mech-garage.json
```

A custom matrix JSON can select independent presets for each squad position. Each named friendly squad faces every named enemy squad on every map. Use `null` for a side's map-default roster, `current:atlas` or `current:viper` for exported drafts, and `saved:1`, `saved:2`, and so on for named saves in the export. The list command prints those IDs with their saved names. Older saved presets without a source use the Atlas combatant template in simulations and retain their exact equipment.

```json
{
  "maps": ["scrap-yard", "duel"],
  "friendly": {
    "Artillery with my Viper": ["atlas-artillery", "current:viper"],
    "Shield with field support": ["atlas-bulwark", "viper-support"]
  },
  "enemy": {
    "Factory pair": ["atlas-factory", "viper-factory"],
    "Map defaults": null
  },
  "count": 20,
  "seed": 1
}
```

Each output line reports the map, both named squads and their preset IDs, seeds, wins, timeouts, and aggregate combat diagnostics. A timeout means the simulation reached its 30-round cap without a victor.


## 0.30 First Contact

Start a playtest on First Contact, the default map. Other maps use full visibility. The default squad begins with zero enemy contacts. Use E for the nearest detected enemy, Alt+E for direct observation from the current mech, Ctrl+E to cycle all live contacts and F to command your squad. Scan battlefield lists current and last known contacts. The combat log and enemy narration follow what your squad observed. Diagnostic exports include hidden state for analysis.

In 0.30.2, reachable square announcements identify detected Overwatch coverage and earlier reaction triggers on the movement route. Sequential Tactical uses short action speech, with weapon, hit and destruction cues.

Version 0.30.3 adds N in battlefield keyboard mode for Scan nearby terrain. Enemy narration continues during ordinary navigation and ends on explicit skip, a new enemy phase, mission restart or exit, or disabling the assistant voice.

## 0.31 Radar, masking and jamming

First Contact has three information levels. Passive radar shows a numbered contact and its square. Direct sight identifies the mech and shows Armor. An Advanced radar module or a targeted active scan unlocks resistances and attack forecasts. Open Utilities with Q or open the selected enemy's actions to scan. Scanning costs 2 AP and 12 Energy with an eight-square range and requires a squad contact.

Signature masking blocks passive radar, including advanced radar. A detected enemy within six squares can be jammed for 2 AP and 12 Energy with a Targeted jammer. The target keeps direct sight and squad-shared contacts. Radar returns after its side's next turn. The garage offers all three shoulder modules. Default First Contact enemies include a masked Reaper and a Wraith with a jammer.

Version 0.31.1 asks for confirmation before a manually fired explosive shot when its intended impact, scatter, or a cover impact could hurt a friendly mech. Cancel shot is focused first.

Version 0.31.2 starts arrow-key exploration from the commanded mech after an E or F shortcut, including the Alt and Ctrl variants. The first arrow key explores one square in its direction.

Version 0.32.0 adds movement planning. In battlefield mode, select an enemy with E, explore a destination with arrows and press P for a weapon and blast preview. Home then P checks the current position. T opens targeting on any square. U reverses one safe movement command per press, including in First Contact.

## 0.33.0 melee practice

Choose Close Quarters, then Restore selected map default combatants, then Start playtest. With Alt+Shift+G, press Home, Right three times, then P. Enter moves to D5. Right once and T opens strikes against D6. U works until the attack commits. Use the Brawler preset on either team or mount melee parts on Atlas and Viper in the garage. Your saved builds are preserved.

## Assistant speech in 0.33.1

Assistant speech rate defaults to 1.8 times normal. Choose a rate from 1 to 3 in Audio settings. The browser remembers your selection when local storage is available. Effects presentation speed is independent.

## 0.33.2 tactical controls

Press S for AP and status. A adds one Aim level. Use the same mount and target for repeated aimed attacks. P and T report estimated or analyzed hit chances and critical chance on hit. Switching between Brace, Evade and Overwatch requires confirmation.
