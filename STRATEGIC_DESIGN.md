# Strategic layer — campaign design and development plan

Recorded December 18–19, 2026 from Anthony's design discussions. Sections 1–10 capture intended feature direction; section 11 records implemented first-slice behavior. Section 10 records the latest confirmed decisions and supersedes earlier conflicting proposals. Numerical balance, content, personnel formulas, faction relationships and integration schema remain undecided. The tactical prototype remains independently playable. Narrative canon belongs in the separate private franchise documentation.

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

The closed tactical beta remains independent. First strategic vertical slice: accessible isolated command center, campaign save/resume, simulated clock/event queue, credits/ledger, replenishing routine contracts, briefing, deployment to existing combat, validated debrief/settlement, equipment purchase and repeat. Use existing catalog and scenario capabilities; preserve sandbox. Include a mock-result path for isolated strategic tests. Add recurring costs and simple repairs with balance fixtures; do not require a complete personnel system for this slice. Next add simple conditional story and scheduled special contracts, then rated specialists, staffing, research/manufacturing and intelligence as justified. Later expand factions/world events, facilities/geography and persistent multiplayer.

Proposed engineering acceptance: deterministic seeded contracts and clock tests, no duplicate settlement or expenses after reload, validated versioned mission handoff, accessible keyboard/screen-reader navigation and text-equivalent reports, no hidden-intel leakage, existing tactical regression suite intact. Keep campaign saves separate from device preferences and sandbox data. Do not change combat rules merely to enable strategic UI. No implementation or numerical balance is approved by this documentation update alone.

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

Research and engineering remain the next independent strategic slice: shop purchases already-existing equipment immediately; research unlocks technology/blueprints; engineering consumes time and credits to manufacture into existing spare inventory. Ownership and blueprint knowledge are separate. Start with one project/order per department; defer raw materials, recruitment and dynamic market simulation. No research or engineering runtime shipped in 0.38.0.
