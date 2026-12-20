# Strategic layer — campaign design and development plan

Recorded December 18–19, 2026 from Anthony's design discussions. Sections 1–10 capture intended feature direction; sections 11–12 record implemented behavior through 0.38.0. [Section 13](#13-approved-next-campaign-slice--pilot-recruitment-assignments-and-mech-procurement-december-19-2026) records the approved pilot recruitment, assignments and complete mech procurement design (implemented in 0.38.1; see section 14), and supersedes earlier conflicting personnel priorities/proposals. Initial pilot skill and compensation values are defined there for playtesting; other numerical balance, specialist formulas, faction relationships and detailed integration schemas remain open. The tactical prototype remains independently playable. Narrative canon belongs in the separate private franchise documentation.

## 1. Vision and development boundaries

The player leads a remote mech mercenary organization, not just a combat squad. Between deployments they manage personnel, contracts, credits, equipment, research and faction relationships. Strategic choices change available equipment, operational options and the circumstances of tactical missions; tactical outcomes drive the next strategic choices. The goal is a compelling management game in its own right, informed by XCOM-style campaign management and the personnel-driven R&D progression of Metal Gear Solid V: The Phantom Pain, without copying their specific content or interfaces.

Develop this as a parallel workstream that can be played and tested without the tactical engine. Keep the tactical sandbox intact. Recommended starting organization: an isolated strategic entry point, modules, data and focused tests within the existing repository; a distinct repository is an option later if the isolation or release workflow actually warrants it. No new repository is required by this proposal.

Strategic development should need only this document, the relevant source, a small project map and the shared interface contract, not the full tactical engine/audio context. Conversely, combat work should not require loading strategic implementation. This may reduce context and regression overhead, but does not guarantee lower AI usage. Parallel work should avoid simultaneous changes to shared contracts without coordination.

## 2. Personnel and departments

Establish R&D and engineering as a core management system:
- Research/science: assign scientists to technology projects, investigate materials or systems, unlock new research branches and blueprints.
- Development/engineering: assign engineers to design/develop and manufacture mech parts or other equipment using available blueprints and resources.
- Research can increase tactical capability (new components, improvements, new technology), mech efficiency (resource use, weight, reliability where modeled), or strategic capability and efficiency (manufacturing, procurement, logistics, intelligence or operational capacity). Specific tech effects are design candidates, not new combat rules.
- Personnel acquisition through hiring or finding/recruiting people is a desired feature to explore. Individual ratings or specialties should influence department effectiveness, project eligibility or throughput, inspired by personnel-driven progression. Consider meaningful assignment tradeoffs rather than a single mandatory best rating.
- Keep science and engineering distinct in responsibility; a shared project may require both. Do not assume separate departments beyond these or mandatory real-world time progression.
- Open decisions: rating scale and specialties, recruitment sources and costs, assignment capacity, salaries/upkeep, prerequisites, project duration and time advancement, parallel projects, blueprint ownership, production costs and cancellation/refunds.

## 3. Economy and equipment

- Missions/contracts generate credits. Credits fund purchases; shops sell mech parts and the resources needed by R&D and manufacturing.
- Establish a persistent inventory of owned parts and resources and integrate those with the garage and deployment loadouts when ready. Equipment purchases, researched unlocks, manufacturing and mission rewards should be distinct acquisition paths.
- Accommodate the planned equipment model: weapon category, subtype, damage type, model, mount and unique instance ID. Allow many variants and potential randomized properties without changing the tactical command vocabulary or requiring unique prerecorded dialogue. See ARCHITECTURE.md Phase 4.
- Suggested economic decisions to test later: buy a ready-made component versus invest in research/manufacturing; save for stronger equipment versus fund personnel; accept profitable contracts versus invest in faction relationships. Repairs, replacing destroyed mechs, salvage, personnel upkeep, sale prices and resource scarcity remain open, not approved charges.
- Prevent unintended duplication or double rewards. Shared catalogs should use stable IDs and a single source of truth for combat stats; the strategic layer owns ownership, inventory and economics, not damage/AP/range formulas.

## 4. Factions and contract reputation

- Mercenary contracts belong to factions or corporate sponsors. Undertaking missions changes standings with the sponsoring faction and may harm relationships with opposing or competing factions accordingly.
- Players may specialize in one or two factions, or spread work across multiple factions. Neither strategy should automatically be optimal: focused loyalty may unlock better benefits while diversification preserves broader access.
- Standing affects mission availability, shop discounts and other faction benefits. Possible additional benefits: exclusive parts, research access, resources or privileged contracts; specific benefits require design.
- Recommended model: explicit faction IDs and a configurable relationship/standing-impact table per contract. Do not automatically decrease standing with every other faction equally; allied, neutral, rival or hostile relationships can matter. Clarify whether acceptance, success, failure or abandonment triggers changes before implementation. Preview known standing consequences/access requirements.
- Open decisions: initial standings, range/thresholds, reputation gain/loss, price discounts, eligibility, recovery from hostility, alliances and whether faction-specific story branches can lock each other out. Names and histories are private lore work.

## 5. Mission generation, objectives and briefings

- Ordinary contract battlefields are procedurally/randomly generated. Special story missions use authored maps and planned encounters. Existing sandbox maps remain available for repeatable tests and training.
- Vary objective types rather than requiring annihilation in every mission. Candidate templates: defend an area or supply shipment, escort a vehicle, secure/recover an object, eliminate a designated enemy, attack a facility, reach extraction, reconnaissance. Each needs its own success/failure/partial-result conditions and tactical engine support before it is selectable. Existing engine currently implements elimination only.
- Mission generation should consider objective, map/terrain, deployment, difficulty, faction, enemy composition and rewards. Proposed deterministic generation seeds support regression, replay and bug reproduction. Validate map reachability, cover usability, legal spawns, objective access and fog/public intelligence; avoid random maps that cannot be completed. Use size constraints for balance and performance, not as a substitute for accessible panning.
- Briefings are primarily TTS-produced and voiced, evoking a remote mercenary contract briefing rather than first-person exposition. Always include equivalent accessible text: sponsor, objective, known intel, constraints and compensation; distinguish known from unknown information. Authored story briefings may use recorded/TTS-generated audio. For procedural contracts, use structured briefing templates and reusable clips or on-demand speech for variable details, rather than recording every combination. Exact delivery pipeline remains undecided.
- After action: present objective outcome, damage/losses, compensation, reputation changes and other consequences in accessible text, with optional audio. Do not expose hidden combat information merely because a briefing or result is voiced.

## 6. Autonomous enemies and rival pilots

- Ordinary enemy mechs are autonomous and do not have voiced pilot chatter. They still have combat sound effects and accessible detection/outcome information.
- Special minibosses and bosses can be human-controlled rival-pilot mechs, operated remotely in keeping with the setting. Give these rivals distinctive TTS-generated voices using the same broad production approach as friendly pilots; not every enemy requires a recording.
- Use authored or reusable contextual lines for introductions, combat events and defeat when appropriate. Rival transmissions remain subject to public information/fog rules, avoid revealing hidden identity or position prematurely, and use the existing radio priority, ducking and speech pacing contracts. Whether these rivals have persistent names, reputations or recurring encounters is open.
- Do not change tactical AI or pilot radio in this documentation milestone. In tactical runtime, rival voice eligibility should be an explicit role/metadata distinction rather than an implicit consequence of stronger stats.

## 7. Strategic/tactical interface — proposed boundary, not finalized schema

Treat both layers as separately testable systems connected by a versioned, data-only mission handoff. No direct dependency from the tactical engine on campaign UI, shop, personnel or research modules.

- Strategic owns persistent campaign state: credits, resources/inventory, personnel, project progress, faction standings, available/accepted contracts and applied results.
- Tactical owns mission state: grid, terrain, deployed units, action economy, combat RNG, fog, objectives, legal actions and authoritative outcome.
- Launch request (proposed fields): unique mission/contract ID, schema version, seed, objective and rules configuration, generator parameters or authored map ID/version, friendly roster/loadout instance snapshots, enemy scenario configuration, allowed public briefing data. Only pass stats/unlocks relevant to the mission, not a live reference to campaign state. Maintain standalone sandbox entry.
- Result (proposed fields): mission ID, schema version, outcome and objective status, unit/equipment condition/losses and eligible recovered items, plus a reference to the existing diagnostic report. The strategic layer computes reward and standing changes from the accepted contract and validated outcome rather than asking tactical combat to mutate balances. Apply a completed mission once; support rejection of duplicate, mismatched or stale results. Any retreat/restart/failure handling needs explicit rules.
- Shared catalog and identifiers: use current equipment data and validated stable IDs as the starting reference; coordinate future randomized instances and save schema changes with TCI Phase 4B. Version interface and saved campaign data; validate before launch and result application. Keep the current garage sandbox saves independent until migration is deliberately defined.
- Test strategic progress using simulated fixture outcomes, no combat required. Test tactical combat using fixture launch configurations, no campaign required. Add a narrow end-to-end round-trip test only at the integration milestone.

## 8. Recommended development sequence (proposed)

Release-first override: see the [ROADMAP.md release gates and ranked backlog](ROADMAP.md#release-first-priority-policy-december-18-2026). The closed tactical beta must not wait for any strategic feature. For the first campaign, complete the contract → existing battle → validated reward → shop/equipment → save/resume loop before adding research/personnel depth. Keep S0/S1 minimal and perform the S3 connection before S2 expansion. Curated maps and accessible text briefings suffice initially; the wider sequence below describes future milestones, not launch requirements.

1. S0: Agree on the smallest campaign loop, stable identifiers, data contract and isolated strategic prototype. Build a straightforward accessible menu/text UI with a mock mission result; no tactical refactor.
2. S1: Contracts, one credit balance, inventory, shops and repeatable rewards. Add a few data-defined placeholder factions and use configurable standing changes/access/discounts.
3. S2: Personnel roster, R&D/engineering assignment, a small technology tree and manufacturing. Test project progression and resource expenditure with explicit fixtures. Use the confirmed time model in section 10.
4. S3: Connect one accepted contract to the existing elimination sandbox and return one validated result. Preserve separate playtest mode and verify idempotent settlement.
5. S4: Expand objective rules and deterministic map generation one mission type at a time; authored story maps, voiced briefings and post-mission reports.
6. S5: Special rival pilot encounters and additional campaign content. Expand economic and research balance, faction-specific mission chains and accessibility/device playtesting.

Steps can overlap where the interface is stable; the release-first override above takes precedence over the listing order. The tactical command interface roadmap continues separately. No commitment to exact order beyond prioritizing the independent prototype and explicit handoff; adjust after playtesting.

## 9. Accessibility and verification

Use keyboard-first native controls, logical headings, focus management and labeled tables/lists for personnel, projects, shops, factions and contracts. Offer text tree/list navigation for prerequisites and tech paths rather than relying on a visual graph. Explicitly identify affordability, blocked prerequisites, consequences, selected personnel, project progress and outcomes; avoid color-only status. Preserve OS dictation/voice control and explore native voice shortcuts for strategic actions only after the core management UX is established. Keep strategy and combat tests focused; use seeded reproducibility, state validation, save/load checks, and manual AT tests before accessibility claims.


## 10. December 19 decisions and implementation guardrails

### Confirmed vision and identity

- Tactical combat is the primary source of fun. Strategic management enhances it, supplies worldbuilding and offers independent goals for interested players. Skilled tactical players must succeed without deep strategic optimization. No mandatory strategic grind or waiting.
- The player is the company owner in strategy and commander in tactical mode, not a salaried executive. Executives are appointable personnel; the owner retains authority.
- Inspirations: modern XCOM for controlled strategic time, Armored Core for contracts and mission profitability, MGSV for rated personnel and departmental development. Do not copy their content or reproduce scientists/engineers as XCOM-style collectible resources.
- Independent strategic goals may include intelligence networks, commercial activity, infrastructure, geographic base placement and regional influence. Defer extensive base building, geographic logistics and multiplayer until justified by playtesting.

### Time

Confirmed: start with XCOM-style player-controlled simulated time; eventual goal is a persistent real-time world without mandatory waiting or login obligations. Proposed implementation: separate clock, event scheduler and campaign state; inject a manual/test clock, simulated clock and eventually authoritative server clock. Store timestamps and resolve due events in deterministic order; elapsed-time processing can avoid constant server ticking. Local persistence is suitable for prototyping, not authoritative competitive play. Proposed controls: pause, resume, acceleration, advance to next event, auto-pause for important events. Initially no offline progression; pause during tactical combat and garage by default, with a configurable operational duration charged for missions rather than mapping combat turns directly to strategic minutes. Exact rates, durations and event policies remain open. Persistent mode must address offline costs, missed opportunities, concurrency and server authority before release.

### Mission categories and progression

- Job board: always replenished, randomly generated contracts of varying difficulties. Players can repeatedly undertake routine work independently of story progression. Begin with supported elimination objectives and curated maps/seeded encounter variation as an incremental step toward procedural maps.
- Story: authored narrative missions, generally available when unlocked; conditional availability, occasional appearances and time windows where appropriate. Completion can unlock multiple competing faction branches, regions, employers, technology and new contract types.
- Special: occasional unusually lucrative opportunities with special circumstances, potentially time-sensitive, offering credits, rare equipment, personnel or intelligence. May be authored or generated.
- Example loop: routine contracts → special opportunity → upgrade squad → story mission → competing faction missions unlock → more routine work and intelligence investment → informed faction choice. Intelligence can reveal narrative facts as well as enemy composition and terrain; it should not prescribe a morally correct choice. Routine work remains available throughout.
- Proposed fixed threat tiers rather than automatic scaling to player power; exact scale and rewards open. Use one mission data model and engine handoff for all categories. Preserve existing fog and accessible briefing rules.
- Save policy remains open: user favors consequences for routine/special missions and story retries, or a campaign-start choice. Candidate modes: Standard (reload any), Mercenary (story retries only), Ironman (no rewind). Suspend/resume is distinct from rewinding and should be available in all modes. Design recovery from losses without making every failure terminal; exact salvage, reserve equipment, loans and emergency contracts are proposals.

### Economics

Confirmed: Armored Core-style itemized after-action income and expenses, including ammunition consumption, with careful balance so costs are meaningful but not excessively punitive. Reward tactical efficiency, not just victory. Balance energy weapons against ammunition weapons using existing tactical performance, energy/heat requirements and acquisition costs; do not impose arbitrary equivalent fees. Exact energy costs, repairs, deployment charges, salvage and bonuses need balancing. Avoid detailed wear simulation initially.
- Recurring expenses include base upkeep and salaries, especially individual pilots and specialists; specialists should be the highest-paid personnel. General staff also cost money. Capital expenses include equipment, facilities and R&D; passive commercial income is a future opportunity.
- Proposed ledger records itemized credits/debits and unique settlement IDs. Track actual consumption and damage in tactical results where supported, calculate financial consequences in strategy, apply once. Do not double-charge repair costs if repairs are purchased separately.
- Keep small companies sustainable; avoid mandatory grinding or a bankruptcy spiral. Proposed safeguards: outsourcing, downsizing, reliable routine work, recovery options, optional executives and later automation. Exact starting assets, salaries, expense cadence, debt and recovery rules are open.

### Personnel, roles and departments

For the now-approved pilot-specific skills, recruitment, wages and assignments, see section 13. The following broader specialist/department design remains a future proposal where not confirmed.

Confirmed: named individually rated specialists and pilots; ordinary departmental staff represented by headcounts rather than individually simulated characters. Specialists are expensive, assignable leaders whose competencies multiply workforce effectiveness. Departments should support scientific research, engineering/manufacturing and eventually other strategic capabilities. A strong specialist with fewer staff can match a weaker specialist with more staff (e.g. A-grade with 24 versus S-grade with 16). Workforce, specialist and facility investments should provide alternative paths to output.

Candidate roles (not all required): CEO (overall management), CFO (finance/procurement), COO (operations/logistics), CTO (technology integration), Chief Science Officer (research), Chief Engineer (manufacturing/repairs), CHRO/CHO (personnel), Chief Intelligence Officer, Chief Security Officer, Chief Commercial Officer and Chief Medical Officer. Use unambiguous role IDs; avoid acronym collisions. Proposed: one active assignment per specialist; CEO may later automate routine management within owner policies/budgets. Start with few or no executives; ordinary services remain accessible without them. Exact role weights, eligibility, salary and staffing rules are open.

Confirmed direction: universal 1–100 numerical competencies across disciplines, displayed as report-card letter grades. Avoid overly broad science as a single competency. Candidate grade bands: F 1–19, E 20–34, D 35–49, C 50–64, B 65–79, A 80–94, S 95–100. S should be rare. Numerical scores, not rounded grades, drive effectiveness. Candidate discipline catalog (26; not final):
- Science: Physics, Chemistry, Materials Science, Biology, Medicine.
- Engineering/technology: Mechanical Engineering, Electrical Engineering, Computer Science, Robotics, Systems Engineering, Industrial Engineering.
- Business: Finance, Commerce, Logistics, Management, Leadership, Human Resources.
- Intelligence/security: Intelligence Analysis, Espionage, Counterintelligence, Security, Diplomacy.
- Military: Tactics, Strategy, Weapons Systems, Reconnaissance.

Proposed: use stable data-driven competency IDs, generate coherent professional backgrounds rather than independent random scores, and derive role/project effectiveness from weighted relevant disciplines. Generic Technology may be replaced by more specific disciplines; final catalog open. Examples: reactor research uses Physics/Electrical Engineering; composite armor uses Materials Science/Chemistry; targeting AI uses Computer Science/Robotics; neural interfaces use Medicine/Electrical Engineering. Executive suitability can differ from project expertise (e.g. a brilliant physicist versus a stronger research administrator).

Proposed output = workforce × specialist effectiveness × facility efficiency. Illustrative multipliers A 1.5 and S 2.25 yield 36 units for either 24 or 16 employees respectively; this is not a locked formula. Candidate continuous interpolation anchors: score 1=0.5, 25=0.75, 50=1, 75=1.5, 90=1.8, 100=2.25. These anchors do not guarantee the illustrative grade equivalence for every individual; tune later. Avoid morale, aging, retention, poaching, detailed management tiers and individual general staff simulation initially.

### Release-first implementation sequence and acceptance

The closed tactical beta remains independent. First strategic vertical slice: accessible isolated command center, campaign save/resume, simulated clock/event queue, credits/ledger, replenishing routine contracts, briefing, deployment to existing combat, validated debrief/settlement, equipment purchase and repeat. Use existing catalog and scenario capabilities; preserve sandbox. Include a mock-result path for isolated strategic tests. Add recurring costs and simple repairs with balance fixtures; do not require a complete personnel system for this slice. Authored story/special contracts arrived in 0.38.0. Next address squad expansion with pilot recruitment, assignments and complete mech procurement (section 13); then minimal research/manufacturing, with rated specialists, staffing and intelligence deferred until justified. Later expand factions/world events, facilities/geography and persistent multiplayer.

Proposed engineering acceptance: deterministic seeded contracts and clock tests, no duplicate settlement or expenses after reload, validated versioned mission handoff, accessible keyboard/screen-reader navigation and text-equivalent reports, no hidden-intel leakage, existing tactical regression suite intact. Keep campaign saves separate from device preferences and sandbox data. Do not change combat rules merely to enable strategic UI. These section 10 proposals do not by themselves approve implementation or numerical balance. The later section 13 records the separately approved pilot/procurement design and initial test values.

## 11. First playable campaign slice (0.37.4)

The first high-value campaign slice (not a tactical beta release blocker) is implemented. As of 0.38.0 the strategic command center opens directly; the independent sandbox is developer-only. The command center uses native form controls and text reports. The sandbox remains separately playable with its existing independent garage. No tactical rules were changed.

- Local version-1 campaign state under `tactical-mech.campaign.v1`: company name, clock, one credit ledger, owned mounted parts/spares, persistent armor, next contract/part IDs, board, accepted deployment and most recent debrief. All actions write before updating the strategic UI; invalid or unsupported saves are not reset. A stale-tab comparison rejects conflicting writes (not a server-grade concurrency guarantee).
- Starting capital 10,000 CR; factory Atlas and Viper. Three fixed threat tiers with seeded sponsor, curated map, enemy composition and combat seed. Completing or abandoning a contract replaces only its slot. Sponsors are placeholders, not lore canon. Rewards 4,000 / 7,000 / 11,000 CR on victory, zero otherwise. Operations advance 3 / 4 / 6 hours. Manual advance by 1 hour, 24 hours or next payroll; no continuous acceleration yet. Day boundaries charge 450 CR base upkeep and 200 CR per pilot (850 CR daily). No offline simulation.
- Handoff: campaign.js creates an engine game using existing composeEncounter/newGame and independent owned loadout snapshots; persistent armor is applied to friendly units. The trusted in-browser game returns contract ID/version, objective status, final friendly armor and total magazine-plus-reserve consumption per ammo type. Tactical engine never mutates campaign state. Victory/defeat/draw settles on completion; explicit abandonment applies current condition and consumption with no payment. Duplicate or mismatched settlements are rejected; operation time and salary charges are applied in the same persisted transition.
- Ammo costs per consumed round: light 3, heavy 15, missile 70, artillery 100 CR. Energy shots have no per-shot charge. Ammunition is replenished for the next deployment; no ammo stockpile simulation. Repair costs are quoted at debrief, not deducted until authorized: 15 CR per missing armor plus 1,000 CR recovery surcharge for a disabled hull. Disabled mechs cannot deploy until recovered; if both are disabled an emergency repair may use an overdraft. No permanent pilot deaths or irreversible destroyed inventory in this slice.
- Shop uses existing catalog and validates complete builds, mounts and ammo weight through the engine. Prices rounded from 1,000 + 85 × part weight. Browse and buy compatible parts even when a mech is damaged or destroyed. Purchase-only adds the part to aggregate spare inventory; purchase-and-install and fitting an owned spare both preserve the number of missing armor points, with removed parts returned to inventory. Installation is blocked if the mech is destroyed or the projected maximum armor would leave zero current armor; recovery or repairs remain separate paid operations. Fitting an owned spare costs no purchase fee. No selling yet. All prices / wages / rewards / repair and recovery policies are provisional.
- Accepted deployments persist, but re-opening after a refresh restarts the same seeded fight from its saved initial roster; there is no mid-battle turn checkpoint or final Ironman policy. Return via Mission panel. At 0.37.4 there were no manual multiple campaign slots, reset control, story/special contracts, continuous strategic clock, project scheduler beyond daily payroll, research, specialists, real-time persistence, or multiplayer. Authored contracts arrived in 0.38.0 (below).

Verification: nine campaign model tests cover save validation, clock/payroll boundaries, deterministic contracts, real engine ammo consumption and reload accounting, settlement validation, repair/recovery, persistent armor and inventory. Browser integration regression covers deterministic real combat victory, shop and resume/abandonment via existing UI on desktop and mobile, configured in CI. Actual screen reader and live audio testing remain required. See PROJECT_MAP.md for entry points.


## 12. Authored missions and provisional factions (0.38.0)

High-value campaign slice, separate from tactical beta requirements. Meridian Industrial Consortium, Aegis Directorate, and Free Systems Coalition are temporary names and identities, **not established Echo Protocol canon**. New jobs reference these sponsors; old job sponsor labels remain valid. No standing or faction-exclusive shop rules yet.

Main missions unlock sequentially on victory: First Contract (eliminate a single scout, 4,500 CR), Broken Signal (destroy the designated Wraith command mech, 7,000 CR), Hold the Line (survive three hostile phases or win by elimination early, 9,500 CR). Each uses an existing arena and fixed seed and roster. Operation Blackout is an immediately available optional special mission: destroy three 35-armor arrays on Siege against five defenders. No elimination or extraction required. Victory payment 14,000 CR; 1,500 CR for all deployed mechs surviving, 1,000 CR for completion by round six. Values are provisional; one or both operational mechs can deploy. All mission objects and objective details are public; exact enemy loadouts remain undisclosed in briefing.

Successful authored contracts are marked completed and cannot pay out again. Defeat, draw or abandonment leaves them available for a new attempt while preserving time, armor and ammo costs. Job rotation is unchanged. Existing v1 saves missing completedMissions and nextAttempt default to no progress; active authored attempts carry a unique serial, preventing stale results from a failed prior attempt. Pending battle resume still restarts from stored deployment conditions.

Research and engineering remain a subsequent independent strategic slice, after the approved pilot recruitment and mech procurement slice (section 13): shop purchases already-existing equipment immediately; research unlocks technology/blueprints; engineering consumes time and credits to manufacture into existing spare inventory. Ownership and blueprint knowledge are separate. Start with one project/order per department; defer raw materials, specialist recruitment and dynamic market simulation. No research or engineering runtime shipped in 0.38.0.

## 13. Approved next campaign slice — pilot recruitment, assignments and mech procurement (December 19, 2026)

**Status: approved design; implemented in 0.38.1 (see section 14 for shipped details and verification limitations).** This is the next high-value strategic slice, not a closed tactical beta gate. Anthony's Operation Blackout playtest with Atlas and Viper revealed a real squad-expansion barrier. Give players a sustainable way to assemble three to five operational pilot/mech pairs before adding research and engineering. Preserve fixed mission threats, the existing tactical turn rules, and routine contracts as a recovery/progression path. Do not require personnel min-maxing to win. Names, backgrounds and callsigns generated by the game are procedural campaign content, not additions to shared Echo Protocol canon. All numerical starting balance values below are approved as initial test values, not final tuned values.

### 13.1 Pilot identity and ownership

- A pilot is a persistent individual with a stable ID, randomly generated first and last names, a randomly generated specialty-themed nickname (**callsign**), professional background, nine numerical skills, existing voice-profile ID, hiring fee, daily salary, status, assignment and service record. For example, Maya "Longshot" Reyes could be strong in Ballistics, and Jonah "Circuit" Hale strong in Electronic Warfare. Examples are illustrative, not fixed recruits.
- Generate coherent professional backgrounds with affinities for related competencies (e.g. sharpshooter, artillery technician, energy weapons specialist, close-combat veteran, reconnaissance/skirmisher, systems technician, EW operator, generalist). A background suggests talent; it is not a hard class or restriction on which mech or weapon a pilot may use.
- Select callsigns randomly from a curated pool corresponding to the pilot's strongest competency, with deterministic tie-breaking for equal scores. Generalized or leadership-themed callsigns may be used where appropriate. Make them short, pronounceable, and distinct in typed and spoken commands; exclude collisions (case/normalization included) with active roster and current candidates, and parser-reserved or ambiguous command words. Ensure enough alternatives or a deterministic unique fallback as the roster expands. Do not generate a new identity on every display or reload.
- Keep the six existing recorded profiles (Atlas, Viper, Bravo, Charlie, Echo, Delta) independent of callsigns. Pick a stable voice once when generating a candidate, preferring variety; reuse profiles when necessary rather than imposing a six-pilot cap or recording new clips for every name. Voice profile follows the **pilot**, not the chassis or callsign string. Use the callsign in public unit naming, telemetry, radio attribution and typed/voice targeting; distinguish the actual pilot from the voice asset. In campaign battles, do not fall back to random reassignment merely because a callsign is new.
- Keep Atlas and Viper as the starting pilots' callsigns and recorded profiles; generate their first and last names deterministically once, then persist them. Their current factory hulls (or existing modified owned hulls) remain separate assets.
- Pilots remotely operate mechs. A destroyed/disabled hull does not kill, injure or otherwise permanently penalize its pilot; the pilot returns to reserve when the mission settles and can be assigned another operational owned mech. The disabled hull and installed parts remain owned and recoverable under the current repair policy. No permanent mech loss, salvage, pilot injury, fatigue or morale in this slice.

### 13.2 Skill generation and interpretation

Apply the universal numerical rating scale already selected in section 10. Each of the nine pilot competencies is an integer from 1 to 100, displayed as the numerical rating plus letter grade. Rating 50 is neutral. Letter grades are descriptive, not discrete modifiers.

| Grade | Scores |
|---|---|
| F | 1–19 |
| E | 20–34 |
| D | 35–49 |
| C | 50–64 |
| B | 65–79 |
| A | 80–94 |
| S | 95–100 |

Generate related competencies using a background profile, not nine unrelated uniform rolls. Starting profile ranges: primary 65–95; secondary 50–85; supporting 35–65; unrelated 15–50. Include affordable low-rated and generalist profiles, and rare exceptional S ratings (including rare 96–100 primary rolls). Exact background weights, probability distributions and name/callsign pools are implementation and balance details; keep them data-driven, seeded and auditable. Exceptional candidates must not be required for normal progression. Assess a pilot by fitness for the intended equipment and job, not by a single overall rank.

| Competency | Rating 1 | Rating 50 | Rating 100 | What it affects |
|---|---:|---:|---:|---|
| Ballistics | −15 pp | 0 | +15 pp | Kinetic weapon accuracy |
| Energy Weapons | −15 pp | 0 | +15 pp | Energy weapon accuracy |
| Ordnance | −15 pp | 0 | +15 pp | Missile, rocket and artillery/explosive ordnance accuracy |
| Melee Combat | −15 pp | 0 | +15 pp | Melee attack accuracy |
| Piloting | −5 pp | 0 | +5 pp | Passive evasion |
| Tactical Awareness | −10 pp | 0 | +10 pp | Overwatch attack accuracy, in addition to the applicable weapon competency |
| Technical Operations | −20% | 0 | +20% | Relative amount restored by active tactical repair/recharge abilities |
| Electronic Warfare | −1 square | 0 | +1 square | Applicable active scan/jam ability range |
| Leadership | None | None | None | Recorded but reserved for later squad/management systems |

pp = percentage points, not relative percent. A 60% base chance plus 10 pp becomes 70% before other factors; a 20-armor repair increased by 20% restores up to 24 armor. Use the operator's applicable skill, not the skill of the repair recipient or target. Weapon competency classification must be explicit and data-driven (exactly one applicable competency per attack, including melee precedence; rocket/missile/indirect artillery ordnance rather than treating every ammo-fed weapon as Ballistics). Do not infer it from damage type alone, displayed part name or callsign; classify every supported attack, including existing melee and square/object targeting. Tactical Awareness applies only to an actual overwatch reaction and must agree with the forecast, not to ordinary shots. Preserve the existing overwatch penalty.

Implementation default for interpolation (provisional until tested): linear on each side of neutral, using (rating − 50)/49 for scores 1–50 and (rating − 50)/50 for scores 50–100, multiplied by the listed positive endpoint magnitude. Contract: 1, 50 and 100 must map exactly to the stated endpoints. Keep underlying accuracy/evasion precision; convert percentages to engine probability units at the boundary. Round whole-square range adjustments and support amounts to nearest integer (halves away from zero for signed modifiers) consistently in previews and effects. For support round the resulting amount, then clamp to actual missing resources. Do not round ratings to letter grades for effects.

Apply accuracy to the existing pre-cover accuracy calculation, preserving range, Aim, cover, reaction penalty and final hit/evasion rules. Apply Piloting to effective passive evasion with nonnegative and existing overall limits; retain the equipment-derived passive/active caps and base build values, so a pilot cannot exceed existing legal evasion limits. EW changes applicable active ability range only, with legal nonnegative range and unchanged activation/targeting, fog and disclosure rules; it does not alter passive sensor statistics or invent an ability. Technical Operations changes only restored armor/Energy from existing active abilities, not regeneration, repair bills, AP/Energy costs, range, charge limits, capacity, or ability availability; no resurrection or free extra uses. No pilot skill changes AP, MP, weapon damage, critical chance, armor, resistance, installed equipment stats, weight, reactor capacity, ammo capacity, or enemy intelligence. No bonuses to enemy/autonomous or sandbox units in this slice. Ordinary units without a pilot rating remain at the neutral baseline.

### 13.3 Starting pilots and compensation

Preserve Atlas and Viper's established gameplay identities with these initial ratings:

| Competency | Atlas | Viper |
|---|---:|---:|
| Ballistics | 75 | 80 |
| Energy Weapons | 65 | 65 |
| Ordnance | 75 | 45 |
| Melee Combat | 50 | 45 |
| Piloting | 60 | 75 |
| Tactical Awareness | 65 | 70 |
| Technical Operations | 50 | 50 |
| Electronic Warfare | 45 | 70 |
| Leadership | 50 | 50 |

New recruit fee and daily salary tier are based on the arithmetic mean of the highest three of the nine competencies; compare the unrounded mean to grade thresholds (e.g. 79.9 remains B until 80). This reflects strong specialties rather than rewarding mediocrity across all disciplines. No negotiations or faction modifiers initially.

| Fee/salary tier | Top-three rating average | One-time hire fee (CR) | Daily salary (CR) |
|---|---|---:|---:|
| Recruit | Below 50 (D or below) | 500 | 100 |
| Competent | 50 to below 65 (C) | 1,500 | 200 |
| Experienced | 65 to below 80 (B) | 3,000 | 350 |
| Elite | 80 to below 95 (A) | 6,000 | 600 |
| Exceptional | 95–100 (S) | 12,000 | 1,000 |

**Starting contract exception (implementation default):** Atlas and Viper start employed, with no hire charge and their existing 200 CR/day contracts, despite B-tier top-three averages. This preserves the current 850 CR/day starting total (450 base + 400 pilots) and avoids unexpectedly increasing existing players' costs. This is a specific starter contract, not a general discount or a different competency formula. Their salary is shown explicitly; all new recruits use the table. Revisit starter compensation and tiers only after economy playtests.

Charge the hiring fee once immediately on successful commitment; reject insufficient funds with no state mutation. Salary is earned by every employed pilot, assigned or in reserve, at existing 24-hour strategic day boundaries, not per deployment or real-world time. Do not prorate in the first slice. Show current daily payroll and next due time, and quote projected payroll before hiring. Preserve existing base upkeep, debt/repair policies and itemized accounting. Dismissal is immediate, free and confirmed; unassign the pilot, keep the mech and its parts, and stop future salary charges (no retroactive refund). No initial rehiring or retention negotiation. A dismissal must not change historical debrief or ledger records.

### 13.4 Recruitment and strategic time

- Six visible candidates are generated when a campaign is founded/migrated. Each advertises their name, callsign, background, skill ratings/strongest talent, voice identity (where useful), fee and wage; compare detail before hiring.
- Generate a new six-candidate pool at each 72-hour strategic refresh boundary. Hiring removes that candidate from the pool immediately; leave the others available until refresh. Refresh replaces unhired candidates, never employed pilots. No free reroll on closing the screen, saving, reloading, hiring or changing tabs. A hired record cannot be acquired twice, and a dismissed pilot is not reinserted as an available candidate.
- Use a persistent recruitment seed/counter independent from combat and contract RNG; identities, scores, voice and prices are stable within a pool. A deterministic refresh through multiple boundaries must give the same final state as equivalent incremental advances. Persist refresh timestamp and pool/counters with ledger transactions.
- Strategic time remains player-controlled; deployment settlement and explicit time advancement process due payroll and recruitment events in chronological order, with payroll processed before recruitment refresh at the same hour (implementation default). No offline waiting or real-world timer. Allow a text indication of hours/date until refresh; reuse existing advance controls rather than requiring a new time engine. No automatic spending on refresh.

### 13.5 Roster, assignments and deployment

- Pilots and owned mechs have independent stable IDs and independent records. Maintain one-to-one assignment: a pilot can control at most one owned operational mech, and a mech can have at most one assigned pilot. Pilot is either employed and assigned, employed and in reserve, deployed (derived from accepted snapshot), or no longer employed. Hull is owned, assigned/unassigned, operational/damaged or disabled; no pilot is permanently bound to a hull type. Unassigned operational hulls stay in garage. An assigned hull retains parts and condition when the pilot changes. Assign only an operational hull; successful recovery returns it to the garage for optional reassignment.
- Hiring places a pilot in reserve; assignment and unassignment are free strategic actions outside an active deployment. Show both current and proposed assignment before commitment. Moving to an occupied mech requires explicit confirmation of the reassignment/unassignment and results in a valid one-to-one relation. Do not silently displace a different pilot.
- No gameplay hard cap on the roster or owned mech inventory initially; credits, wages, repair and purchase costs are the constraints. Campaign deployments may include up to five distinct operational assigned pilot/mech pairs (existing engine maximum); mission data may specify a lower cap. Choose the squad explicitly at acceptance, confirm available equipment/condition and prevent missing, duplicate, unassigned, disabled or over-cap selections. Only selected pilots and their mechs participate. Unselected crew and hulls remain owned. Lock personnel and loadout/economy changes during an accepted deployment, as with current active-mission policy.
- Each mission can advertise a recommended squad size and an enforceable maximum only where appropriate; recommendation is not a minimum. Operation Blackout should recommend four to five mechs because of its five defending enemies. Do not automatically scale threat or change the three-object demolition goal, reward, or force elimination. Re-evaluate its intended challenge with three, four and five mechs including reasonable skill/equipment combinations.
- Keep a durable service record (at least missions participated in and victories, with non-victory outcomes represented consistently, including abandonment). Increment once per settled sortie for each deployed pilot, never reserve crew or duplicate settlement. Do not fabricate historical sortie statistics from a partial legacy ledger. For this release there is no experience gain, level, manual skill points or on-the-job rating change. Future learn-by-doing can improve particular used skills, with lower skills generally growing faster, without allocating points manually.

### 13.6 Complete mech procurement and relationship to the shop

Hiring alone cannot expand a two-hull company. Add a Garage procurement subtab for ready-to-operate builds using the existing legal catalog and loadout presets, rather than a new chassis design system. Start with a modest selection covering combined-arms/assault, scout/skirmisher, heavy defensive, long-range/sniper, and close-range/brawler roles, using validated preset builds and existing slots, ammo and equipment rules. These roles are use cases, not mandatory pilot classes. Purchase creates a fresh independently owned hull with a new stable ID, independent mounted parts/instance IDs, legal magazine/reserve load and full armor; there is no lead time or automatic hire. The newly owned hull remains unassigned until a pilot is assigned. Multiple copies of a preset are distinct assets.

Show complete equipment, current build stats, full price, starting condition, and purchase eligibility. Derive the package price consistently from its installed parts and the existing pricing model (count each distinct installed part once, even if two-handed). Exact package formula, any hull/package premium or discount, and ammunition treatment are **provisional balance decisions** for implementation and economy testing; quote an affordable legal entry-level mech, not a sum that makes a third deployment practically unreachable. Test starting 10,000 CR, current job payouts and costs, starting payroll and repair, hire fee and purchase quote together. Target: the player can afford a competent third pilot and usable third mech after a few successful ordinary missions with reasonable expenses, and work toward a squad of four or five without compulsory grinding or waiting. Do not quietly change existing rewards, shop prices or repair rates to hit this target; assess and present tuning if needed.

The individual parts shop remains distinct: buy already-existing parts immediately into spare inventory or install through the current validated refit path; owned spares remain usable. Purchased hulls use the same part and damage/repair mechanisms and shop previews as existing hulls. No selling, custom fabrication, duplicate inventory accounting, rare loot or new equipment class is required to make this loop work. Research later unlocks knowledge/blueprints; engineering later spends time/credits producing unlocked equipment into inventory. Neither replaces hiring, ready-made procurement, or the immediate parts shop. Unlocks/ownership remain separate.

### 13.7 Strategic interface and accessibility

Add a primary Personnel tab to the fixed-viewport strategic command center with Roster, Recruitment and Assignments subtabs. Roster lists full name, callsign, status, assignment, strongest talent, salary and service summary; recruitment lists six offers and refresh time; assignments clearly pair stable crew identities with owned hull name/type and condition. Use meaningful native tables, labeled buttons and form controls, per-row actions, text/number/grade comparisons and accessible detail/confirm dialogs with focus restoration. Show exact skill numbers and effects in detail, not grade/color alone. Expose fee, daily cost, next payroll, insufficient credits and disallowed assignment reasons in text before confirmation. After a hire/dismiss/purchase/assignment, announce the result once and preserve predictable focus. Include a clear empty state for reserves, candidates and garage availability. No drag/drop-only assignment or icon-only controls.

Garage procurement is separate from individual part shopping; all owned hulls, including newly purchased ones, remain available to existing inspection, repairs and refit controls. Readouts distinguish unmodified equipment stats from pilot-specific effective accuracy, evasion and relevant utility effects; mission previews show the assigned pilot and the same skill-adjusted calculations used in battle. No forecast may expose hidden enemy stats. Keep squad selection and briefing accessible with keyboard/screen reader and responsive layout; include textual mission recommendation and maximum. In combat keep stable friendly callsigns, the established tactical keyboard/typed/native voice command path, and the six existing audio assets and priority behavior. No new recorded audio prerequisite.

### 13.8 Persistence and implementation boundary

This is a schema-changing feature; implement explicit validated migration before replacing the old hardcoded Atlas/Viper loops. Keep the existing campaign storage key and use an explicit new schema version or equivalent versioned migration, never silently clear a legacy or invalid save. Generate deterministic legacy identities and map the previous mech keys to stable hull IDs and starting pilot IDs without regenerating installed parts, ammo, damage, credits, ledger rows, clock, board/progress, authored retry counters or most recent debrief. Preserve old ledger labels and results. If a 0.38.0 mission is already accepted, preserve its original selected hulls/pilots, seed, objective, attempt identity and neutral skill behavior until settled/abandoned; new pilot modifiers apply to newly accepted missions. Maintain existing reload semantics (restart from accepted battle start, not an invented mid-battle checkpoint). Persist only fully validated successful migrations; report unsupported/corrupt saves and preserve original data. Test idempotence including stale-tab protection.

Campaign model owns generated recruit/contract identities, payroll, financial transactions, assignments, stable owned-hull/part IDs and service records. Extend the save validator for unique references, nonorphan assignments, ranges, legal builds, recruitment timing and affordability. At acceptance, persist a versioned immutable deployment snapshot keyed by mission/attempt, with mappings from battle unit IDs to pilot and hull IDs, approved pilot ratings/voice profile/callsign and starting loadout/condition. Existing tactical engine builds validated units from snapshot, owns skill-aware forecasts/resolution using one shared modifier calculation, and never mutates campaign state or consumes recruitment RNG. Radio uses explicit profile metadata for campaign pilots; sandbox keeps current profile assignment and independent presets/storage.

At debrief, validate mission ID, attempt/result version and unit mapping, apply condition/ammo to the correct hulls and service record to the correct pilot IDs, release assignments for disabled mechs and retain their owned assets. Apply reward, expenses, condition, service increments, elapsed strategic time, payroll, pool refresh and mission rotation/progress together in one persisted transition. Duplicate or stale outcomes must not pay, cost, increment service, or rotate a board/pool twice. Keep public reports free of hidden enemy data. UI is not a second authority for skills, price, compatibility or accounting.

### 13.9 Implementation order and acceptance criteria

Implement this as a small integrated campaign upgrade, independent of the closed tactical beta. No new procedural story, enemy AI, deep staffing or economy infrastructure is required.

1. Define validated pilot identities, skills/background generation, recruitment pool/time and wages; migrate existing saves and implement hiring/dismissal and service-record model with deterministic tests.
2. Separate owned hull records and assignments, add legal complete build procurement and dynamic repair/refit/selection paths, and replace the fixed two-pilot array through the accepted deployment/result mapping. Ensure an operational third pair can actually deploy and settle.
3. Add the shared tactical pilot modifier path, explicit campaign radio profiles, accurate forecasts and accessible Personnel/Procurement views, and integrate dynamic strategic squad choice. Keep fallback baseline for sandbox/unrated units. Verify end-to-end, not isolated mock UI only.
4. Playtest the economy, story missions and Operation Blackout with expanded squads; adjust provisional balance deliberately after evidence. Only then proceed to the small research/engineering loop.

Required verification before calling the feature implemented:
- Seeded generation survives reload; names/callsigns, grades and talent associations, nonuniform profiles, unique IDs, rare S, profile reuse and candidate refresh are valid. Test two refresh boundaries, hiring removal, same-hour payroll/refresh and equivalent stepped versus combined time.
- Exact grading/fee thresholds, starter salary exception, insufficient credits, no duplicate hire/part purchase, reserve wages, dismissal, assignment collisions, disabled hull release, prices/legal preset builds, and one-to-five deployment capacity. Verify repair and refit of any purchased hull.
- Migrate a fresh and an old 0.38.0 save, including changed loadouts, damaged/disabled hulls, active generated and authored contracts, prior reports/progress, and invalid-save rejection. Reload active missions deterministically; old pending fight remains baseline. Test stale/duplicate results, payroll and service record once, distinct pilot and hull consequences after reassignment.
- For all active competency effects test 1, 50, 100 and intermediate values, weapon classification, cover and evasion caps, direct and overwatch forecasts, repair/recharge range/cost/charge limits, EW range and fog, Leadership no-op, enemy/sandbox baseline and actual engine outcome versus preview. Preserve armor/damage/ammo/energy use and all existing tactical/objective regressions.
- Browser integration: create/load company, inspect and compare recruits, hire, purchase complete hull, assign, accept and finish real three-plus-unit battle; reload and inspect ledger, crew and hull condition; repeat with disabled hull and non-victory. Check five-unit cap, rejection states, keyboard tab order/native dialogs/focus, narrow viewport, typed and mocked native-voice commands and correct radio identity. Real NVDA/VoiceOver, microphone and live audio checks remain separate from automated coverage.
- Evidence of economy accessibility: track net credits after several representative routine/main contracts, time and daily wages, purchase/repair prices, and deployable pair count. Compare Blackout completion/attrition at expanded squad sizes using fixed seeds; do not equate ability to field five with guaranteed victory.

### 13.10 Deliberate deferrals

Defer learn-by-doing rating growth, training, manual leveling, personality traits, injury/death, fatigue/morale, retention/rehiring, prestige/gated recruitment, faction reputation effects on hiring, rated rival/enemy pilots, Leadership effects, specialist recruitment, executives, staff headcounts, department throughput, research/manufacturing and larger economy/world simulation. The universal competency foundation in section 10 still applies to future specialists; their discipline catalog and departmental formulas remain proposals. This slice is specifically recruitment, ownership, meaningful skill differences, deployment and sustainable squad expansion. The sandbox remains developer-only and independent, and no narrative faction or character canon is finalized here.


## 14. Personnel and procurement first playable slice (0.38.1)

The section 13 design is implemented: generated persistent candidates, nine skills, six existing voice profiles, recruitment refresh every 72 simulated hours, starter contracts at 200 CR/day, dynamic reserve/assigned payroll, hiring/dismissal, one-to-one independent assignments, five-pair campaign deployment, pilot service records, and intact recoverable wrecks. Leadership and skill growth remain deferred. Blackout recommends four to five units; encounter threat, objective and reward are unchanged.

- Existing storage key remains `tactical-mech.campaign.v1`; stored schema is version 2. A validated migration retains Atlas/Viper hull keys, parts, armor, credits, clock, board, prior ledger and authored progress. Pilot IDs are independent (pilot-atlas, pilot-viper, pilot-recruit-N), purchased hull IDs are mech-N. Accepted legacy deployments use neutral skill effects, original seed/condition and the existing restart-from-start semantics. New acceptances snapshot the exact pair mapping and skill/voice profile/loadout/condition with an attempt serial for all contracts. Results validate IDs before settlement, release disabled hull assignments, update deployed pilots' service records once and apply ordinary expense/reward/clock logic. No silent reset.
- Package prices are provisional: 55% of the sum of installed distinct catalog part prices, rounded to the nearest 100 CR, with factory ammo included. Initial Viper factory 7,700 CR; Atlas factory 10,400; shield bulwark 14,600; railgun marksman 11,000; close-range brawler 9,300. The existing part shop retains its individual price model. All packages create independent new mounted instances. A seeded economy fixture fields three pairs after an ordinary victory; actual profitability/attrition and Blackout challenge still require playtesting.
- Accessible command center tabs: Personnel (Roster, Recruitment, Assignments) and Garage (Mech procurement, Maintenance, Equipment shop, Spare parts). Pilot detail dialog gives exact ratings and effect values, salary/fee, contextual hire/dismiss and focus return. Assignment confirms displaced pilot; dynamic deployment checkboxes include assigned callsign, hull and condition. Garage shows base loadout stats and separate assigned pilot effects. Purchased hulls are initially unassigned. Select new pairs at mission acceptance.
- Shared skill helpers in personnel.js drive engine accuracy, effective evasion, reactions, active support amount and scan/jam range. Neutral sandbox and autonomous hostiles are unchanged. Campaign radio selects explicit profile IDs, independently of displayed callsigns. No new equipment, recorded audio, story canon, R&D or engineering.
- Verification: model coverage includes seeded generation, refresh/payroll equivalence, package prices and real tactical handoff, five-unit cap, disabled hull release, legacy migrations and skill forecast/reaction/support agreement. Browser CI includes recruitment, procurement, assignment, reload, a three-unit engine-resolved mission and debrief. Automated tests do not establish real screen-reader/voice/audio behavior. Verify CI and manually playtest the expanded squad before further economic or mission tuning.
