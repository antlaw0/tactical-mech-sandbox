# Strategic layer — campaign design and development plan

Recorded December 18, 2026 from Anthony's design discussion. This document captures intended feature direction, not implemented mechanics. Numerical costs, time progression, content, personnel formulas, faction relationships and integration schema remain undecided. Tactical prototype 0.37.0 remains independently playable. Narrative canon belongs in the separate private franchise documentation.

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
3. S2: Personnel roster, R&D/engineering assignment, a small technology tree and manufacturing. Test project progression and resource expenditure with explicit fixtures. Decide time model before implementation.
4. S3: Connect one accepted contract to the existing elimination sandbox and return one validated result. Preserve separate playtest mode and verify idempotent settlement.
5. S4: Expand objective rules and deterministic map generation one mission type at a time; authored story maps, voiced briefings and post-mission reports.
6. S5: Special rival pilot encounters and additional campaign content. Expand economic and research balance, faction-specific mission chains and accessibility/device playtesting.

Steps can overlap where the interface is stable; the release-first override above takes precedence over the listing order. The tactical command interface roadmap continues separately. No commitment to exact order beyond prioritizing the independent prototype and explicit handoff; adjust after playtesting.

## 9. Accessibility and verification

Use keyboard-first native controls, logical headings, focus management and labeled tables/lists for personnel, projects, shops, factions and contracts. Offer text tree/list navigation for prerequisites and tech paths rather than relying on a visual graph. Explicitly identify affordability, blocked prerequisites, consequences, selected personnel, project progress and outcomes; avoid color-only status. Preserve OS dictation/voice control and explore native voice shortcuts for strategic actions only after the core management UX is established. Keep strategy and combat tests focused; use seeded reproducibility, state validation, save/load checks, and manual AT tests before accessibility claims.
